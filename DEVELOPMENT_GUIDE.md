# Jarvis HUD 开发经验与架构指南

本文档总结了本项目（Jarvis HUD）开发过程中的核心架构决策、遇到的技术陷阱以及解决方案。旨在为后续功能扩展提供最佳实践参考。

## 1. 核心架构设计 (Architecture Design)

### 1.1 技术栈选择
*   **前端框架**: React 18 + TypeScript + Vite
*   **3D 引擎**: Three.js + React Three Fiber (R3F)
*   **视觉算法**: Google MediaPipe (Hand Landmarker)
*   **样式方案**: Tailwind CSS v4 + 独立 SCSS (混合模式)

### 1.2 状态管理：Context 模式
**设计原因**：手势识别（MediaPipe）是一个极高开销的计算过程，且其结果（手部坐标）需要同时被 **2D UI**（HUD数据显示）和 **3D 场景**（地球旋转控制）消费。
*   **实现**：`HandTrackingContext.tsx`
*   **优势**：
    1.  **单例模式**：确保整个应用只初始化一次 MediaPipe 实例，避免重复加载 10MB+ 的模型文件。
    2.  **解耦**：3D 场景只负责“渲染”，逻辑层负责“计算”。即使 3D 渲染崩溃，手势逻辑依然在运行。

## 2. 关键技术难点与解决方案 (Key Challenges & Solutions)

### 2.1 MediaPipe 模型加载与 CDN 加速 (最重要的经验)
**问题**：
1.  MediaPipe 的核心文件 (`vision_wasm_internal.wasm`) 和模型文件 (`hand_landmarker.task`) 体积巨大 (共约 10MB)。
2.  默认从 Google 服务器加载，国内访问极慢或超时。
3.  单一 CDN 节点（如 unpkg）可能不稳定，导致应用白屏。

**解决方案：并行竞速 (Parallel CDN Race)**
我们在 `HandTrackingContext.tsx` 中设计了一套“赛马机制”：
*   **策略**：同时向 4-5 个优质 CDN 节点（饿了么、知乎、jsDelivr、Unpkg）发起 `GET` 请求。
*   **原理**：利用 `Promise.race`，谁先返回结果，就使用谁的 Base URL 下载剩余的大文件。
*   **兜底**：如果所有 CDN 都失败，或者超时（3秒），自动降级使用本地服务器 (`/public/models`) 的文件。
*   **代码细节**：
    ```typescript
    // 为什么用 GET 不用 HEAD？
    // 经验：部分 CDN 对 HEAD 请求支持不佳或视为攻击拦截，GET 虽然有载荷但连接成功率最高。
    const response = await fetch(testUrl, { method: 'GET', mode: 'cors' });
    ```

### 2.2 WebAssembly (WASM) 的 MIME 类型问题
**问题**：部署到 Nginx 后，浏览器报错 `TypeError: Failed to execute 'compile' on 'WebAssembly': Incorrect response MIME type`。
**原因**：Nginx 默认配置可能不识别 `.wasm` 文件，将其 Content-Type 设为了 `application/octet-stream` 或 `text/plain`，而浏览器严格要求必须是 `application/wasm`。
**解决方案**：
*   **Nginx 配置**：必须在 `mime.types` 或 `server` 块中显式添加映射。
*   **Gzip**：WASM 文件压缩率极高，开启 Gzip 可将传输体积减少 50% 以上。

### 2.3 React Three Fiber (R3F) 的渲染陷阱
**问题**：报错 `Text is not allowed in the R3F tree!`。
**经验**：
*   R3F 的 `<Canvas>` 内部不同于普通的 HTML DOM，它只能包含 Three.js 的对象（如 `<mesh>`, `<group>`）。
*   **绝对禁止**：在 R3F 组件中直接写文本（如 `<div>hello</div>`）或留有没被注释掉的空格/换行。
*   **正确做法**：如果要在 3D 场景中显示文字，必须使用 `@react-three/drei` 提供的 `<Html>` 组件，或者使用 `<Text>` 组件将其渲染为 3D 纹理。

## 3. 扩展开发指南 (Extension Guide)

### 3.1 增加新的 3D 元素
1.  **文件位置**：`src/components/Scene3D.tsx`
2.  **资源加载**：
    *   贴图/模型请放在 `public/textures` 或 `public/models`。
    *   **必须**使用 `config.ts` 中的 `getAssetPath()` 包裹路径，否则在子目录部署时会 404。
    *   *错误示例*：`useTexture('/textures/map.jpg')`
    *   *正确示例*：`useTexture(getAssetPath('textures/map.jpg'))`

### 3.2 修改手势交互逻辑
1.  **逻辑位置**：`src/components/Scene3D.tsx` 中的 `useFrame` 循环。
2.  **平滑处理**：
    *   不要直接将手部坐标赋值给物体旋转，会产生剧烈抖动。
    *   **必须**使用线性插值 (Lerp)：
    ```typescript
    // targetRotation 是手势算出的目标值，rotation 是当前值，0.1 是平滑系数
    earthRef.current.rotation.y = THREE.MathUtils.lerp(earthRef.current.rotation.y, targetRotation, 0.1);
    ```

### 3.3 样式开发规范
遵循项目初期设定的“样式分离”原则：
*   组件逻辑：`ComponentName.tsx`
*   组件样式：`ComponentName.scss` (如果样式复杂) 或 Tailwind Utility Classes (如果样式简单)。
*   保持 TSX 文件整洁，避免大量的 styled-components 定义混杂在逻辑代码中。

## 4. 部署运维清单 (DevOps Checklist)

每次发布到生产环境前，请检查：

1.  **Vite Base Path**: 确保 `vite.config.ts` 中的 `base` 与服务器子目录一致 (如 `/jarvis/`)。
2.  **Nginx 配置**:
    ```nginx
    location /jarvis/ {
        alias /path/to/dist/;
        try_files $uri $uri/ /jarvis/index.html; # 支持 React Router 刷新
    }
    types {
        application/wasm wasm; # 关键！
    }
    gzip_types application/wasm; # 关键！
    ```
3.  **本地模型文件**: 确保 `public/models` 目录下包含 `vision_wasm_internal.js`, `vision_wasm_internal.wasm`, `hand_landmarker.task` 三个文件，以防 CDN 全灭。

## 5. 目录结构说明

```
src/
├── components/
│   ├── CameraBackground.tsx  // 摄像头底层背景
│   ├── HUDOverlay.tsx        // 2D 界面层 (SVG/DOM)
│   ├── InfoPanel.tsx         // 右侧信息面板
│   ├── Scene3D.tsx           // 核心 3D 场景 (Earth, Spaceship)
│   └── SkeletonCanvas.tsx    // 手部骨架绘制层
├── context/
│   └── HandTrackingContext.tsx // 核心逻辑：MediaPipe 初始化与状态分发
├── config.ts                 // 全局配置 (CDN 列表, 路径处理)
└── App.tsx                   // 组装层
public/
└── models/                   // 必须包含本地兜底模型文件
```

