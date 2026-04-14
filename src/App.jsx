import React from "react";
import { Link, Route, Routes, useParams } from "react-router-dom";

const projectLicense =
  typeof __PROJECT_LICENSE__ === "string"
    ? __PROJECT_LICENSE__
    : "Project license is unavailable.";

const lessonModules = import.meta.glob("./content/problems/*.json", {
  eager: true
});

const problems = Object.values(lessonModules)
  .map((module) => module.default)
  .sort((a, b) => a.id.localeCompare(b.id));

const sections = [
  {
    id: "getting-started",
    title: "Getting Started",
    to: "/getting-started",
    path: "/getting-started",
    note: "Understand the project goal, open-source workflow, and official installation references for Octave and Python."
  },
  {
    id: "contribute",
    title: "Contribute Guide",
    to: "/contribute",
    path: "/contribute",
    note: "How to add problems, keep JSON structure consistent, and submit clean pull requests."
  }
];

function SectionIcon({ id }) {
  if (id === "contribute") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M7.5 2A3.5 3.5 0 1 0 9 8.66v2.43A3.5 3.5 0 1 0 11 14v-2.91a3.5 3.5 0 0 0 2.5-3.34V6h2.84A3.5 3.5 0 1 0 16.5 4H12a1 1 0 0 0-1 1v2.5a1.5 1.5 0 1 1-3 0A3.5 3.5 0 0 0 7.5 2Zm9 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"
        />
      </svg>
    );
  }
  if (id === "getting-started") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M4 3h9a4 4 0 0 1 4 4v14H6a2 2 0 0 1-2-2V3Zm13 18h1a2 2 0 0 0 2-2V7a4 4 0 0 0-4-4h-1.5A5.98 5.98 0 0 1 17 7v14ZM8 8h7v2H8V8Zm0 4h7v2H8v-2Zm0 4h5v2H8v-2Z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 4h16v16H4V4Zm2 2v12h12V6H6Zm2 2h8v2H8V8Zm0 4h8v2H8v-2Z"
      />
    </svg>
  );
}

function normalizeExternalUrl(url) {
  return url.startsWith("www.") ? `https://${url}` : url;
}

function renderTextWithAutoLinks(text, keyPrefix) {
  const urlRegex = /(https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+)/g;
  const trailingPunctuationRegex = /[),.;:!?]+$/;
  const nodes = [];
  let lastIdx = 0;
  let match;
  let idx = 0;

  while ((match = urlRegex.exec(text)) !== null) {
    const rawUrl = match[0];
    const cleanUrl = rawUrl.replace(trailingPunctuationRegex, "");
    const trailing = rawUrl.slice(cleanUrl.length);

    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }

    nodes.push(
      <a
        key={`${keyPrefix}-u-${idx}`}
        className="legal-link"
        href={normalizeExternalUrl(cleanUrl)}
        target="_blank"
        rel="noopener noreferrer"
      >
        {cleanUrl}
      </a>
    );

    if (trailing) {
      nodes.push(trailing);
    }

    lastIdx = match.index + rawUrl.length;
    idx += 1;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes.length > 0 ? nodes : [text];
}

function renderLicenseWithLinks(text) {
  const markdownLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const nodes = [];
  let lastIdx = 0;
  let match;
  let idx = 0;

  while ((match = markdownLinkRegex.exec(text)) !== null) {
    const [fullMatch, label, url] = match;
    const before = text.slice(lastIdx, match.index);
    nodes.push(...renderTextWithAutoLinks(before, `before-${idx}`));
    nodes.push(
      <a
        key={`md-${idx}`}
        className="legal-link"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {label}
      </a>
    );
    lastIdx = match.index + fullMatch.length;
    idx += 1;
  }

  nodes.push(...renderTextWithAutoLinks(text.slice(lastIdx), "tail"));
  return nodes;
}

function RotatingAxes() {
  const canvasRef = React.useRef(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return undefined;
    }

    let frameId = 0;
    const dpr = window.devicePixelRatio || 1;
    const width = 280;
    const height = 230;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const rotateX = (point, angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        x: point.x,
        y: point.y * cos - point.z * sin,
        z: point.y * sin + point.z * cos
      };
    };

    const rotateY = (point, angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        x: point.x * cos + point.z * sin,
        y: point.y,
        z: -point.x * sin + point.z * cos
      };
    };

    const project = (point) => {
      const depth = 4;
      const scale = 88;
      const p = depth / (depth - point.z);
      return {
        x: point.x * scale * p + width * 0.44,
        y: -point.y * scale * p + height / 2
      };
    };

    const drawAxisLabel = (text, point, color, originPoint) => {
      const dx = point.x - originPoint.x;
      const dy = point.y - originPoint.y;
      const shiftX = dx >= 0 ? 10 : -18;
      const shiftY = dy <= 0 ? -10 : 16;
      const rawX = point.x + shiftX;
      const rawY = point.y + shiftY;
      ctx.font = "600 12px IBM Plex Mono";
      const labelWidth = ctx.measureText(text).width + 8;
      const px = Math.max(5, Math.min(width - labelWidth - 5, rawX));
      const py = Math.max(15, Math.min(height - 5, rawY));
      ctx.fillStyle = "rgba(250, 249, 244, 0.92)";
      ctx.fillRect(px - 3, py - 11, labelWidth, 15);
      ctx.fillStyle = color;
      ctx.fillText(text, px, py);
    };

    const hexToRgba = (hex, alpha) => {
      const clean = hex.replace("#", "");
      const value =
        clean.length === 3
          ? clean
              .split("")
              .map((ch) => ch + ch)
              .join("")
          : clean;
      const r = Number.parseInt(value.slice(0, 2), 16);
      const g = Number.parseInt(value.slice(2, 4), 16);
      const b = Number.parseInt(value.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const drawArrowHead = (from, to, color) => {
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const size = 8;
      const wing = Math.PI / 7;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(
        to.x - size * Math.cos(angle - wing),
        to.y - size * Math.sin(angle - wing)
      );
      ctx.lineTo(
        to.x - size * Math.cos(angle + wing),
        to.y - size * Math.sin(angle + wing)
      );
      ctx.closePath();
      ctx.fill();
    };

    const draw = (time) => {
      const t = time * 0.001;
      ctx.clearRect(0, 0, width, height);

      const origin = project({ x: 0, y: 0, z: 0 });
      const axisLength = 1.28;
      const axes = [
        {
          id: "X",
          color: "#d76435",
          vec: { x: axisLength, y: 0, z: 0 },
          negVec: { x: -axisLength * 0.72, y: 0, z: 0 }
        },
        {
          id: "Y",
          color: "#2d6fc7",
          vec: { x: 0, y: axisLength, z: 0 },
          negVec: { x: 0, y: -axisLength * 0.72, z: 0 }
        },
        {
          id: "Z",
          color: "#1e7a62",
          vec: { x: 0, y: 0, z: axisLength },
          negVec: { x: 0, y: 0, z: -axisLength * 0.72 }
        }
      ];

      const spinY = t * 0.72;
      const tiltX = 0.72 + Math.sin(t * 0.45) * 0.07;

      const transformed = axes.map((axis) => {
        const posRot = rotateX(rotateY(axis.vec, spinY), tiltX);
        const negRot = rotateX(rotateY(axis.negVec, spinY), tiltX);
        return {
          ...axis,
          end: project(posRot),
          negEnd: project(negRot),
          zDepth: posRot.z
        };
      });

      const axisPriority = { X: 0, Y: 1, Z: 2 };
      const ordered = [...transformed].sort((a, b) => {
        const delta = a.zDepth - b.zDepth;
        if (Math.abs(delta) < 0.02) {
          return axisPriority[a.id] - axisPriority[b.id];
        }
        return delta;
      });

      ctx.strokeStyle = "rgba(17, 19, 15, 0.14)";
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i += 1) {
        const p1 = project(
          rotateX(rotateY({ x: -1.45, y: i * 0.32, z: 0 }, spinY), tiltX)
        );
        const p2 = project(
          rotateX(rotateY({ x: 1.45, y: i * 0.32, z: 0 }, spinY), tiltX)
        );
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(17, 19, 15, 0.08)";
      for (let i = -2; i <= 2; i += 1) {
        const p1 = project(
          rotateX(rotateY({ x: i * 0.32, y: -1.45, z: 0 }, spinY), tiltX)
        );
        const p2 = project(
          rotateX(rotateY({ x: i * 0.32, y: 1.45, z: 0 }, spinY), tiltX)
        );
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      ordered.forEach((axis) => {
        const depthAlpha = Math.max(0.42, Math.min(1, 0.65 + axis.zDepth * 0.22));
        ctx.strokeStyle = "rgba(17, 19, 15, 0.24)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(axis.negEnd.x, axis.negEnd.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = hexToRgba(axis.color, depthAlpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(axis.end.x, axis.end.y);
        ctx.stroke();

        drawArrowHead(origin, axis.end, hexToRgba(axis.color, depthAlpha));

        ctx.fillStyle = hexToRgba(axis.color, depthAlpha);
        ctx.beginPath();
        ctx.arc(axis.end.x, axis.end.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "rgba(17, 19, 15, 0.28)";
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 3.6, 0, Math.PI * 2);
      ctx.fill();

      frameId = window.requestAnimationFrame(draw);
    };

    frameId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <figure className="axis-figure" aria-label="Rotating 3D coordinate system">
      <canvas ref={canvasRef} className="axis-canvas" />
    </figure>
  );
}

function RotatingGitHubIcon() {
  return (
    <figure className="gh3d-wrap" aria-hidden="true">
      <div className="gh3d-scene">
        <div className="gh3d-layer gh3d-layer-back">
          <svg viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12 .5C5.73.5.75 5.48.75 11.75c0 5.01 3.24 9.26 7.73 10.76.56.1.77-.24.77-.54 0-.27-.01-1.16-.02-2.1-3.14.68-3.8-1.33-3.8-1.33-.52-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.16 1.74 1.16 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.52-2.5-.28-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.11 1.16a10.87 10.87 0 0 1 5.66 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.55.24 2.7.12 2.98.72.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.56.41.35.77 1.03.77 2.09 0 1.51-.01 2.73-.01 3.1 0 .3.2.65.78.54 4.48-1.5 7.71-5.75 7.71-10.76C23.25 5.48 18.27.5 12 .5Z"
            />
          </svg>
        </div>
        <div className="gh3d-layer gh3d-layer-mid">
          <svg viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12 .5C5.73.5.75 5.48.75 11.75c0 5.01 3.24 9.26 7.73 10.76.56.1.77-.24.77-.54 0-.27-.01-1.16-.02-2.1-3.14.68-3.8-1.33-3.8-1.33-.52-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.16 1.74 1.16 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.52-2.5-.28-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.11 1.16a10.87 10.87 0 0 1 5.66 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.55.24 2.7.12 2.98.72.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.56.41.35.77 1.03.77 2.09 0 1.51-.01 2.73-.01 3.1 0 .3.2.65.78.54 4.48-1.5 7.71-5.75 7.71-10.76C23.25 5.48 18.27.5 12 .5Z"
            />
          </svg>
        </div>
        <div className="gh3d-layer gh3d-layer-front">
          <svg viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12 .5C5.73.5.75 5.48.75 11.75c0 5.01 3.24 9.26 7.73 10.76.56.1.77-.24.77-.54 0-.27-.01-1.16-.02-2.1-3.14.68-3.8-1.33-3.8-1.33-.52-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.16 1.74 1.16 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.52-2.5-.28-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.11 1.16a10.87 10.87 0 0 1 5.66 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.55.24 2.7.12 2.98.72.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.56.41.35.77 1.03.77 2.09 0 1.51-.01 2.73-.01 3.1 0 .3.2.65.78.54 4.48-1.5 7.71-5.75 7.71-10.76C23.25 5.48 18.27.5 12 .5Z"
            />
          </svg>
        </div>
      </div>
      <div className="gh3d-shadow" />
    </figure>
  );
}

function Capacity3DPreview({ block }) {
  const canvasRef = React.useRef(null);
  const values = Array.isArray(block.values) && block.values.length === 3
    ? block.values
    : [];
  const machineLabels = Array.isArray(block.machineLabels) ? block.machineLabels : [];
  const lensLabels = Array.isArray(block.lensLabels) ? block.lensLabels : [];
  const axisTags = block.axisTags || {};
  const axisDescription = block.axisDescription || "";
  const interactionText = block.interactionText || "";
  const machinesTitle = block.machinesTitle || "";
  const lensesTitle = block.lensesTitle || "";

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return undefined;
    }

    const dpr = window.devicePixelRatio || 1;
    const sceneState = { width: 520, height: 300, scale: 94 };
    let frameId = 0;
    const view = {
      yaw: 0.36,
      pitch: 0.62,
      isDragging: false,
      lastX: 0,
      lastY: 0
    };

    const configureSize = () => {
      const parent = canvas.parentElement;
      const parentStyle = parent ? window.getComputedStyle(parent) : null;
      const paddingX = parentStyle
        ? Number.parseFloat(parentStyle.paddingLeft || "0") +
          Number.parseFloat(parentStyle.paddingRight || "0")
        : 0;
      const rawWidth = parent ? parent.clientWidth - paddingX : 520;
      const parentWidth = Number.isFinite(rawWidth) ? rawWidth : 520;

      sceneState.width = Math.max(180, Math.min(680, parentWidth));
      sceneState.height = sceneState.width < 360 ? 248 : 300;
      const widthRatio = sceneState.width / 520;
      sceneState.scale = 94 * Math.max(0.64, Math.min(1.08, widthRatio));
      canvas.width = Math.floor(sceneState.width * dpr);
      canvas.height = Math.floor(sceneState.height * dpr);
      canvas.style.width = `${sceneState.width}px`;
      canvas.style.height = `${sceneState.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configureSize();
    window.addEventListener("resize", configureSize);

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const beginDrag = (x, y) => {
      view.isDragging = true;
      view.lastX = x;
      view.lastY = y;
      canvas.dataset.dragging = "true";
    };

    const moveDrag = (x, y) => {
      if (!view.isDragging) {
        return;
      }
      const dx = x - view.lastX;
      const dy = y - view.lastY;
      view.lastX = x;
      view.lastY = y;
      view.yaw += dx * 0.012;
      view.pitch = clamp(view.pitch + dy * 0.008, 0.2, 1.25);
    };

    const endDrag = () => {
      view.isDragging = false;
      canvas.dataset.dragging = "false";
    };

    const handleMouseDown = (event) => {
      beginDrag(event.clientX, event.clientY);
    };
    const handleMouseMove = (event) => {
      moveDrag(event.clientX, event.clientY);
    };
    const handleTouchStart = (event) => {
      if (event.touches.length < 1) {
        return;
      }
      const touch = event.touches[0];
      beginDrag(touch.clientX, touch.clientY);
    };
    const handleTouchMove = (event) => {
      if (event.touches.length < 1) {
        return;
      }
      const touch = event.touches[0];
      moveDrag(touch.clientX, touch.clientY);
      event.preventDefault();
    };

    canvas.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", endDrag);
    canvas.addEventListener("touchstart", handleTouchStart, { passive: true });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", endDrag);
    window.addEventListener("touchcancel", endDrag);
    canvas.dataset.dragging = "false";

    const rotateX = (point, angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        x: point.x,
        y: point.y * cos - point.z * sin,
        z: point.y * sin + point.z * cos
      };
    };

    const rotateY = (point, angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        x: point.x * cos + point.z * sin,
        y: point.y,
        z: -point.x * sin + point.z * cos
      };
    };

    const project = (point) => {
      const depth = 4.2;
      const scale = sceneState.scale;
      const p = depth / (depth - point.z);
      return {
        x: point.x * scale * p + sceneState.width / 2,
        y: -point.y * scale * p + sceneState.height * 0.72
      };
    };

    const drawPolygon = (points, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(17, 19, 15, 0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const drawTag = (text, point, color = "#11130f", bg = "rgba(250, 249, 244, 0.9)") => {
      ctx.font = "600 10px IBM Plex Mono";
      const textWidth = ctx.measureText(text).width;
      const w = textWidth + 8;
      const h = 14;
      const x = point.x - w / 2;
      const y = point.y - h / 2;
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.fillText(text, x + 4, y + 10);
    };

    const drawArrowHead2D = (from, to, color) => {
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const size = 7;
      const wing = Math.PI / 7;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(
        to.x - size * Math.cos(angle - wing),
        to.y - size * Math.sin(angle - wing)
      );
      ctx.lineTo(
        to.x - size * Math.cos(angle + wing),
        to.y - size * Math.sin(angle + wing)
      );
      ctx.closePath();
      ctx.fill();
    };

    const palette = [
      {
        top: "#f0a786",
        left: "#d76435",
        right: "#bb532b",
        front: "#c75a31",
        back: "#e3825d",
        bottom: "#9f4725"
      },
      {
        top: "#84cbbe",
        left: "#2f8b78",
        right: "#236c5c",
        front: "#287565",
        back: "#58a697",
        bottom: "#1e584b"
      },
      {
        top: "#93b9ef",
        left: "#417fd0",
        right: "#2f63a8",
        front: "#356fbf",
        back: "#6e9de2",
        bottom: "#28558f"
      }
    ];

    const draw = () => {
      ctx.clearRect(0, 0, sceneState.width, sceneState.height);

      const spinY = view.yaw;
      const tiltX = view.pitch;

      ctx.strokeStyle = "rgba(17, 19, 15, 0.1)";
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i += 1) {
        const a = project(rotateX(rotateY({ x: -1.9, y: 0, z: i * 0.7 }, spinY), tiltX));
        const b = project(rotateX(rotateY({ x: 1.9, y: 0, z: i * 0.7 }, spinY), tiltX));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let i = -2; i <= 2; i += 1) {
        const a = project(rotateX(rotateY({ x: i * 0.7, y: 0, z: -1.9 }, spinY), tiltX));
        const b = project(rotateX(rotateY({ x: i * 0.7, y: 0, z: 1.9 }, spinY), tiltX));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      const xPos = [-1.1, 0, 1.1];
      const zPos = [-1.1, 0, 1.1];
      const maxValue = Math.max(...values.flat(), 1);
      const bars = [];

      for (let x = 0; x < 3; x += 1) {
        for (let z = 0; z < 3; z += 1) {
          const h = (values[x][z] / maxValue) * 1.9;
          const cx = xPos[x];
          const cz = zPos[z];
          const w = 0.42;
          const d = 0.42;
          const verts = [
            { x: cx - w / 2, y: 0, z: cz - d / 2 },
            { x: cx + w / 2, y: 0, z: cz - d / 2 },
            { x: cx + w / 2, y: 0, z: cz + d / 2 },
            { x: cx - w / 2, y: 0, z: cz + d / 2 },
            { x: cx - w / 2, y: h, z: cz - d / 2 },
            { x: cx + w / 2, y: h, z: cz - d / 2 },
            { x: cx + w / 2, y: h, z: cz + d / 2 },
            { x: cx - w / 2, y: h, z: cz + d / 2 }
          ];
          const transformed = verts.map((p) => rotateX(rotateY(p, spinY), tiltX));
          const projected = transformed.map((p) => project(p));
          const avgDepth =
            transformed.reduce((sum, p) => sum + p.z, 0) / transformed.length;
          bars.push({
            depth: avgDepth,
            transformed,
            projected,
            value: values[x][z],
            color: palette[z]
          });
        }
      }

      const faceDefs = [
        { idx: [0, 1, 2, 3], colorKey: "bottom" },
        { idx: [4, 7, 6, 5], colorKey: "top" },
        { idx: [0, 3, 7, 4], colorKey: "left" },
        { idx: [1, 5, 6, 2], colorKey: "right" },
        { idx: [0, 4, 5, 1], colorKey: "front" },
        { idx: [3, 2, 6, 7], colorKey: "back" }
      ];

      const faces = [];
      bars.forEach((bar) => {
        faceDefs.forEach((def) => {
          const poly = def.idx.map((i) => bar.projected[i]);
          const depth =
            def.idx.reduce((sum, i) => sum + bar.transformed[i].z, 0) /
            def.idx.length;
          faces.push({
            depth,
            poly,
            color: bar.color[def.colorKey]
          });
        });
      });

      faces.sort((a, b) => a.depth - b.depth);
      faces.forEach((face) => drawPolygon(face.poly, face.color));

      const worldToScreen = (p) => project(rotateX(rotateY(p, spinY), tiltX));
      const axisOrigin = worldToScreen({ x: -1.65, y: 0, z: 1.65 });
      const axisX = worldToScreen({ x: 1.7, y: 0, z: 1.65 });
      const axisY = worldToScreen({ x: -1.65, y: 2.2, z: 1.65 });
      const axisZ = worldToScreen({ x: -1.65, y: 0, z: -1.7 });

      ctx.lineWidth = 2.1;
      ctx.strokeStyle = "#d76435";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisX.x, axisX.y);
      ctx.stroke();
      drawArrowHead2D(axisOrigin, axisX, "#d76435");

      ctx.strokeStyle = "#2d6fc7";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisY.x, axisY.y);
      ctx.stroke();
      drawArrowHead2D(axisOrigin, axisY, "#2d6fc7");

      ctx.strokeStyle = "#2f8b78";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisZ.x, axisZ.y);
      ctx.stroke();
      drawArrowHead2D(axisOrigin, axisZ, "#2f8b78");

      if (axisTags.x) {
        drawTag(axisTags.x, { x: axisX.x + 10, y: axisX.y }, "#d76435");
      }
      if (axisTags.y) {
        drawTag(axisTags.y, { x: axisY.x, y: axisY.y - 10 }, "#2d6fc7");
      }
      if (axisTags.z) {
        drawTag(axisTags.z, { x: axisZ.x - 10, y: axisZ.y }, "#2f8b78");
      }

      xPos.forEach((x, idx) => {
        const p = worldToScreen({ x, y: 0.04, z: 1.78 });
        drawTag(lensLabels[idx], p, "#1f2822");
      });

      zPos.forEach((z, idx) => {
        const p = worldToScreen({ x: 1.82, y: 0.04, z });
        drawTag(machineLabels[idx], p, "#1f2822");
      });

      const tickValues = Array.isArray(block.yTicks) ? block.yTicks : [];
      tickValues.forEach((tick) => {
        const y = (tick / maxValue) * 1.9;
        const p = worldToScreen({ x: -1.8, y, z: 1.65 });
        drawTag(String(tick), p, "#2d6fc7", "rgba(244, 248, 255, 0.9)");
      });

      bars
        .slice()
        .sort((a, b) => a.depth - b.depth)
        .forEach((bar) => {
          const p = bar.projected;
          ctx.fillStyle = "rgba(17, 19, 15, 0.75)";
          ctx.font = "500 10px IBM Plex Mono";
          ctx.fillText(
            String(bar.value),
            (p[4].x + p[6].x) / 2 - 8,
            (p[4].y + p[6].y) / 2 - 5
          );
        });

      frameId = window.requestAnimationFrame(draw);
    };

    frameId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener("resize", configureSize);
      canvas.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", endDrag);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", endDrag);
      window.removeEventListener("touchcancel", endDrag);
      window.cancelAnimationFrame(frameId);
    };
  }, [values]);

  return (
    <section className="capacity3d-shell" aria-label="3D capacity preview">
      <canvas ref={canvasRef} className="capacity3d-canvas" />
      <div className="capacity3d-meta">
        {axisDescription ? <p className="capacity3d-caption">{axisDescription}</p> : null}
        {interactionText ? <p className="capacity3d-caption">{interactionText}</p> : null}
        {machinesTitle ? <p className="capacity3d-caption"><strong>{machinesTitle}</strong></p> : null}
        {machineLabels.length > 0 ? (
          <p className="capacity3d-legend">
            {machineLabels.map((label, idx) => (
              <span key={label} className={`legend-chip legend-${idx}`}>
                {label}
              </span>
            ))}
          </p>
        ) : null}
        {lensesTitle ? <p className="capacity3d-caption"><strong>{lensesTitle}</strong></p> : null}
        {lensLabels.length > 0 ? (
          <p className="capacity3d-legend">
            {lensLabels.map((label) => (
              <span key={label} className="legend-chip lens-chip">
                {label}
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function CodeTabsBlock({ block }) {
  const tabs = Array.isArray(block.tabs) ? block.tabs.filter((tab) => tab?.code) : [];
  const [activeTab, setActiveTab] = React.useState(0);

  const escapeHtml = (text) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

  const highlightCode = (code, language) => {
    const lang = (language || "").toLowerCase();
    const commonKeywords = [
      "if",
      "else",
      "end",
      "for",
      "while",
      "return",
      "function"
    ];
    const octaveMatlabKeywords = ["glpk", "fprintf", "inf"];
    const pythonKeywords = ["def", "import", "from", "None", "True", "False"];
    const keywords =
      lang === "python"
        ? [...commonKeywords, ...pythonKeywords]
        : [...commonKeywords, ...octaveMatlabKeywords];
    const keywordPattern = new RegExp(`\\b(${keywords.join("|")})\\b`, "g");

    return code
      .split("\n")
      .map((line) => {
        let html = escapeHtml(line);
        if (lang === "python") {
          html = html.replace(/(#.*)$/g, '<span class="tok-comment">$1</span>');
        } else {
          html = html.replace(/(%.*)$/g, '<span class="tok-comment">$1</span>');
        }
        html = html.replace(
          /('[^']*')/g,
          '<span class="tok-string">$1</span>'
        );
        html = html.replace(
          /\b(\d+(\.\d+)?)\b/g,
          '<span class="tok-number">$1</span>'
        );
        html = html.replace(keywordPattern, '<span class="tok-keyword">$1</span>');
        return html;
      })
      .join("\n");
  };

  const languageIcon = (language) => {
    const lang = (language || "").toLowerCase();
    if (lang === "python") {
      return (
        <img
          className="tab-lang-logo"
          src="https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg"
          alt=""
          loading="lazy"
        />
      );
    }
    if (lang === "matlab") {
      return <span className="tab-lang-text">M</span>;
    }
    if (lang === "octave") {
      return (
        <img
          className="tab-lang-logo"
          src="https://octave.org/img/octave-logo.svg"
          alt=""
          loading="lazy"
        />
      );
    }
    return <span className="tab-lang-text">{"</>"}</span>;
  };

  React.useEffect(() => {
    if (activeTab >= tabs.length) {
      setActiveTab(0);
    }
  }, [activeTab, tabs.length]);

  if (tabs.length === 0) {
    return null;
  }

  const active = tabs[activeTab] || tabs[0];
  const highlightedCode = highlightCode(active.code, active.language);

  return (
    <section className="code-tabs-shell" aria-label={block.title || "Code examples"}>
      {block.title ? <p className="code-tabs-title">{block.title}</p> : null}
      <div className="code-tabs-picker" role="tablist" aria-label="Language picker">
        {tabs.map((tab, idx) => (
          <button
            key={`${tab.language || tab.label || "lang"}-${idx}`}
            type="button"
            role="tab"
            aria-selected={idx === activeTab}
            className={idx === activeTab ? "code-tab-btn active" : "code-tab-btn"}
            onClick={() => setActiveTab(idx)}
          >
            <span className="tab-lang-icon" aria-hidden="true">
              {languageIcon(tab.language || tab.label)}
            </span>
            {tab.label || tab.language || `Lang ${idx + 1}`}
          </button>
        ))}
      </div>
      <pre
        className="code-tabs-pre"
        dangerouslySetInnerHTML={{ __html: highlightedCode }}
      />
    </section>
  );
}

function renderMathToken(token) {
  if (typeof token === "string" || typeof token === "number") {
    return <>{token}</>;
  }
  if (token && typeof token === "object") {
    if (token.sub !== undefined) {
      return (
        <>
          {token.base}
          <sub>{token.sub}</sub>
        </>
      );
    }
    if (token.sup !== undefined) {
      return (
        <>
          {token.base}
          <sup>{token.sup}</sup>
        </>
      );
    }
  }
  return <>{String(token ?? "")}</>;
}

function MathBlock({ block }) {
  const terms = Array.isArray(block.terms) ? block.terms : [];
  const relation = block.relation || "=";
  const rhs = block.rhs ?? "";
  const hasDenominator = (term) =>
    term &&
    term.den !== undefined &&
    term.den !== null &&
    String(term.den).trim() !== "";

  return (
    <div className="math-block" aria-label={block.title || "Math expression"}>
      {block.title ? <p className="math-title">{block.title}</p> : null}
      <p className="math-line">
        {terms.map((term, idx) => (
          <React.Fragment key={`mterm-${idx}`}>
            {idx > 0 ? <span className="math-op"> + </span> : null}
            {hasDenominator(term) ? (
              <span className="math-frac">
                <span className="math-num">{renderMathToken(term.num)}</span>
                <span className="math-den">{renderMathToken(term.den)}</span>
              </span>
            ) : (
              <span className="math-flat">{renderMathToken(term.num)}</span>
            )}
          </React.Fragment>
        ))}
        <span className="math-op"> {relation} </span>
        <span className="math-rhs">{renderMathToken(rhs)}</span>
      </p>
    </div>
  );
}

function getStepBlocks(step) {
  if (Array.isArray(step.content) && step.content.length > 0) {
    return step.content;
  }

  const legacyBlocks = [];
  if (step.body) {
    legacyBlocks.push({ type: "paragraph", text: step.body });
  }
  if (step.code) {
    legacyBlocks.push({ type: "code", text: step.code });
  }
  if (step.image) {
    legacyBlocks.push({ type: "image", src: step.image });
  }
  if (Array.isArray(step.images)) {
    step.images.forEach((src) => {
      legacyBlocks.push({ type: "image", src });
    });
  }

  return legacyBlocks;
}

function renderStepBlock(block, idx, stepId) {
  if (!block || !block.type) {
    return null;
  }

  if (block.type === "paragraph") {
    return <p key={`p-${stepId}-${idx}`}>{block.text}</p>;
  }

  if (block.type === "heading") {
    const Tag = block.level === 1 ? "h1" : block.level === 3 ? "h3" : "h2";
    return <Tag key={`h-${stepId}-${idx}`}>{block.text}</Tag>;
  }

  if (block.type === "code") {
    return <pre key={`c-${stepId}-${idx}`}>{block.text}</pre>;
  }

  if (block.type === "table") {
    return (
      <div key={`t-${stepId}-${idx}`} className="table-wrap">
        <table className="content-table">
          <thead>
            <tr>
              {block.headers?.map((header, cellIdx) => (
                <th key={`th-${stepId}-${idx}-${cellIdx}`}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows?.map((row, rowIdx) => (
              <tr key={`tr-${stepId}-${idx}-${rowIdx}`}>
                {row.map((cell, cellIdx) => (
                  <td key={`td-${stepId}-${idx}-${rowIdx}-${cellIdx}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (block.type === "image") {
    return (
      <div key={`i-${stepId}-${idx}`} className="formula-image">
        <img src={block.src} alt={block.alt || `Step ${stepId} formula`} />
      </div>
    );
  }

  if (block.type === "tip") {
    return (
      <aside key={`tip-${stepId}-${idx}`} className="tip-box" aria-label="Tip">
        <div className="tip-row">
          <span className="tip-icon" aria-hidden="true">
            i
          </span>
          <p className="tip-title">{block.title || "Tip"}</p>
          <p className="tip-text tip-text-inline">{block.text || ""}</p>
        </div>
      </aside>
    );
  }

  if (block.type === "capacity3d") {
    return <Capacity3DPreview key={`v-${stepId}-${idx}`} block={block} />;
  }

  if (block.type === "codeTabs") {
    return <CodeTabsBlock key={`ct-${stepId}-${idx}`} block={block} />;
  }

  if (block.type === "math") {
    return <MathBlock key={`math-${stepId}-${idx}`} block={block} />;
  }

  return null;
}

function HomePage() {
  return (
    <>
      <header className="hero">
        <div className="hero-top">
          <div className="hero-copy">
            <p className="kicker">LP101</p>
            <h1>Linear Programming. Actually Executable.</h1>
            <p className="subtitle">
              A compact set of LP exercises solved in Python, GNU Octave and MATLAB.
            </p>
          </div>
          <RotatingAxes />
        </div>
        <div className="actions">
          <Link className="action-link" to="/problems">
            Explore Problems
          </Link>
          <Link className="legal-link" to="/license">
            MIT + CC BY 4.0
          </Link>
        </div>
      </header>

      <section className="oss-banner" aria-label="Open source callout">
        <div>
          <p className="oss-kicker">OPEN SOURCE</p>
          <p className="oss-text">
            This project is public on GitHub. If it helped you, drop a star and
            share it.
          </p>
        </div>
        <a
          className="oss-link"
          href="https://github.com/distgr/LP101"
          target="_blank"
          rel="noreferrer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 .5C5.73.5.75 5.48.75 11.75c0 5.01 3.24 9.26 7.73 10.76.56.1.77-.24.77-.54 0-.27-.01-1.16-.02-2.1-3.14.68-3.8-1.33-3.8-1.33-.52-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.16 1.74 1.16 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.52-2.5-.28-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.11 1.16a10.87 10.87 0 0 1 5.66 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.55.24 2.7.12 2.98.72.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.56.41.35.77 1.03.77 2.09 0 1.51-.01 2.73-.01 3.1 0 .3.2.65.78.54 4.48-1.5 7.71-5.75 7.71-10.76C23.25 5.48 18.27.5 12 .5Z"
            />
          </svg>
          <span>Star on GitHub</span>
        </a>
      </section>

      <section className="grid home-sections" aria-label="Project sections">
        {sections.map((item) => (
          <article key={item.title} className="card">
            <p className="path">{item.path}</p>
            <h2 className="card-title">
              <Link className="card-title-link" to={item.to}>
                <span className="card-icon">
                  <SectionIcon id={item.id} />
                </span>
                {item.title}
              </Link>
            </h2>
            <p>{item.note}</p>
          </article>
        ))}
      </section>
    </>
  );
}

function ContributeGuidePage() {
  return (
    <div className="route-enter">
      <header className="hero">
        <div className="contribute-hero-top">
          <div className="hero-copy">
            <p className="kicker">CONTRIBUTE GUIDE</p>
            <h1>How We Contribute</h1>
            <section className="guide-content" aria-label="Contribute content">
              <p>
                This project is intentionally structured to be simple, so anyone
                can contribute and help it grow. All problem content is loaded
                from JSON files. Contributors are not required to write
                JavaScript or HTML to publish lesson content on the website.
                This does not mean frontend contributors are excluded. You are
                absolutely welcome to contribute to the visual design and UX
                improvements as well.
              </p>
            </section>
          </div>
          <RotatingGitHubIcon />
        </div>
        <div className="actions">
          <Link className="action-link secondary" to="/">
            Back Home
          </Link>
          <a
            className="action-link contribute-now"
            href="https://github.com/distgr/LP101"
            target="_blank"
            rel="noreferrer"
          >
            <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 .5C5.73.5.75 5.48.75 11.75c0 5.01 3.24 9.26 7.73 10.76.56.1.77-.24.77-.54 0-.27-.01-1.16-.02-2.1-3.14.68-3.8-1.33-3.8-1.33-.52-1.31-1.26-1.66-1.26-1.66-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.16 1.74 1.16 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.52-2.5-.28-5.13-1.25-5.13-5.58 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.11 1.16a10.87 10.87 0 0 1 5.66 0c2.16-1.46 3.11-1.16 3.11-1.16.62 1.55.24 2.7.12 2.98.72.79 1.16 1.8 1.16 3.03 0 4.34-2.63 5.29-5.14 5.56.41.35.77 1.03.77 2.09 0 1.51-.01 2.73-.01 3.1 0 .3.2.65.78.54 4.48-1.5 7.71-5.75 7.71-10.76C23.25 5.48 18.27.5 12 .5Z"
              />
            </svg>
            <span>Contribute Now</span>
          </a>
        </div>
      </header>
    </div>
  );
}

function GettingStartedPage() {
  return (
    <div className="route-enter">
      <header className="hero">
        <h1>Getting Started</h1>
        <section className="guide-content" aria-label="Getting started content">
          <p>
            Our goal is to teach Linear Programming from simple to advanced
            problems, and solve those models with actual computational tools. We
            care about both parts: understanding the model and running it in
            practice.
            We are open-source friendly and prepare, test, and publish this
            project with open-source tools. This gives us flexibility, transparency,
            and freedom to build reproducible learning workflows.
          </p>

          <p>
            {" "}
            <a
              className="legal-link"
              href="https://wiki.octave.org/Category:Installation"
              target="_blank"
              rel="noopener noreferrer"
            >
              Octave Installation Wiki
            </a>
          </p>
          <p>
            {" "}
            <a
              className="legal-link"
              href="https://www.python.org/downloads/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Python Installation Guide
            </a>
          </p>
          <p>
            {" "}
            <a
              className="legal-link"
              href="https://pyomo.readthedocs.io/en/stable/getting_started/installation.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              Pyomo Installation Guide
            </a>
          </p>
          <p>
            {" "}
            <a
              className="legal-link"
              href="https://scipy.org/install/"
              target="_blank"
              rel="noopener noreferrer"
            >
              SciPy Installation Guide
            </a>
          </p>
      </section>
        <div className="actions">
          <Link className="action-link secondary" to="/">
            Back Home
          </Link>
        </div>
        
      </header>
    </div>
  );
}

function LicensePage() {
  return (
    <div className="route-enter">
      <header className="hero">
        <p className="kicker">PROJECT LICENSE</p>
        <h1>License</h1>
        <p className="subtitle">
          Find out how this project is licensed. The contents of the license are in the LICENSE file in the repository.
        </p>
        <div className="actions">
          <Link className="action-link secondary" to="/">
            Back Home
          </Link>
        </div>
      </header>

      <section className="license-shell" aria-label="Project license content">
        <pre className="license-pre">{renderLicenseWithLinks(projectLicense)}</pre>
      </section>
    </div>
  );
}

function ProblemsPage() {
  const topicReadyProblems = React.useMemo(
    () => problems.filter((item) => item.topic && item.category),
    []
  );
  const topics = React.useMemo(
    () => [...new Set(topicReadyProblems.map((item) => item.topic))],
    [topicReadyProblems]
  );
  const [selectedTopic, setSelectedTopic] = React.useState(topics[0] || "");
  const [selectedCategory, setSelectedCategory] = React.useState("");

  const categories = React.useMemo(() => {
    if (!selectedTopic) {
      return [];
    }
    return [
      ...new Set(
        topicReadyProblems
          .filter((item) => item.topic === selectedTopic)
          .map((item) => item.category)
      )
    ];
  }, [selectedTopic, topicReadyProblems]);

  React.useEffect(() => {
    if (topics.length === 0) {
      setSelectedTopic("");
      return;
    }
    if (!topics.includes(selectedTopic)) {
      setSelectedTopic(topics[0]);
    }
  }, [topics, selectedTopic]);

  React.useEffect(() => {
    if (categories.length === 0) {
      setSelectedCategory("");
      return;
    }
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  const filteredProblems = topicReadyProblems.filter(
    (item) =>
      item.topic === selectedTopic && item.category === selectedCategory
  );

  return (
    <>
      <header className="hero">
        <p className="kicker">PROBLEM PICKER</p>
        <h1>Choose A Problem</h1>
        <p className="subtitle">
          Here you can browse problems, read each lesson step by step, and
          learn by practicing real LP models. You can also add your own
          problems and contribute to the project. For details, see{" "}
          <Link className="legal-link" to="/contribute">
            How We Contribute
          </Link>
          .
        </p>
        <div className="actions">
          <Link className="action-link secondary" to="/">
            Back Home
          </Link>
        </div>
      </header>

      <section className="filters-panel" aria-label="Problem filters">
        <div className="filter-group">
          <p className="filter-label">Topic</p>
          <div className="topic-filter">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                className={
                  topic === selectedTopic
                    ? "topic-btn topic-btn-active"
                    : "topic-btn"
                }
                onClick={() => setSelectedTopic(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <p className="filter-label">Category</p>
          <div className="category-filter">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={
                  category === selectedCategory
                    ? "category-btn category-btn-active"
                    : "category-btn"
                }
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid" aria-label="Problem list">
        {filteredProblems.map((item) => (
          <article key={item.id} className="card">
            <p className="path">{item.sourcePath}</p>
            <h2>{item.title}</h2>
            <p>{`${item.summary}`}</p>
            <div className="card-action">
              {item.status === "published" ? (
                <Link className="mini-link" to={`/problems/${item.id}`}>
                  Start lesson
                </Link>
              ) : (
                <span className="mini-tag">Draft</span>
              )}
            </div>
          </article>
        ))}
        {filteredProblems.length === 0 ? (
          <article className="card">
            <h2>No problems in this category yet.</h2>
            <p>Choose another category or add a new JSON problem file.</p>
          </article>
        ) : null}
      </section>
    </>
  );
}

function ProblemPage() {
  const { problemId } = useParams();
  const problem = problems.find((item) => item.id === problemId);
  const [stepIndex, setStepIndex] = React.useState(0);

  React.useEffect(() => {
    setStepIndex(0);
  }, [problemId]);

  if (!problem || problem.status !== "published") {
    return (
      <section className="hero">
        <p className="kicker">NOT FOUND</p>
        <h1>Problem is not published.</h1>
        <div className="actions">
          <Link className="action-link secondary" to="/problems">
            Back To Picker
          </Link>
        </div>
      </section>
    );
  }

  const steps = problem.steps || [];
  const safeIndex = Math.min(stepIndex, Math.max(steps.length - 1, 0));
  const step = steps[safeIndex];
  const blocks = step ? getStepBlocks(step) : [];
  const progress =
    steps.length > 0 ? Math.round(((safeIndex + 1) / steps.length) * 100) : 0;

  return (
    <>
      <header className="hero">
        <p className="kicker">LP101</p>
        <h1>{problem.title}</h1>
        <p className="subtitle">{problem.summary}</p>
        <div className="actions">
          <Link className="action-link secondary" to="/problems">
            Back To Picker
          </Link>
          <span>{progress}% complete</span>
        </div>
      </header>

      {step ? (
        <section className="lesson-shell">
          <aside className="lesson-nav" aria-label="Lesson steps">
            {steps.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={idx === safeIndex ? "step-chip active" : "step-chip"}
                onClick={() => setStepIndex(idx)}
              >
                <span className="step-chip-id">Step {item.id}</span>
                <span className="step-chip-title">{item.title}</span>
              </button>
            ))}
          </aside>

          <article className="lesson-card">
            <div key={step.id} className="step-stage">
              <p className="path">Step {step.id}</p>
              <h2>{step.title}</h2>
              {blocks.map((block, idx) => renderStepBlock(block, idx, step.id))}
            </div>

            <div className="lesson-actions">
              <button
                type="button"
                className="ghost-btn"
                disabled={safeIndex === 0}
                onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="ghost-btn primary"
                disabled={safeIndex === steps.length - 1}
                onClick={() =>
                  setStepIndex((s) => Math.min(steps.length - 1, s + 1))
                }
              >
                Next
              </button>
            </div>
          </article>
        </section>
      ) : (
        <section className="hero empty-state">
          <p className="kicker">EMPTY</p>
          <h2>No steps in this problem yet.</h2>
        </section>
      )}
    </>
  );
}

function App() {
  return (
    <div className="page">
      <div className="noise" aria-hidden="true" />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/contribute" element={<ContributeGuidePage />} />
          <Route path="/getting-started" element={<GettingStartedPage />} />
          <Route path="/license" element={<LicensePage />} />
          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/problems/:problemId" element={<ProblemPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
