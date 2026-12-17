/**
 * dsh-cursor-ui 3.0.0 — Web 半部
 *
 * 2.x 的按钮是自己往 document.body 里塞绝对定位的 div，再靠 getBoundingClientRect
 * 一次次算坐标、靠 1.5s 巡检自愈 —— 那是「按钮乱跳 / 跑到左下角 / 被顶栏抢位置」的
 * 全部来源。3.0 不再自己造位置：按钮注册进宿主的 conversation.input.dock 槽，
 * 由宿主排在输入框上方，与原生任务/目标同一条 composer 上下文栈。
 *
 * 本文件只负责行为：两个按钮 + 两个浮层 + 设置读写。样式在 assets/skin.css，
 * 由 Host 半部在 <head> 里注入，首帧生效。
 */
window.__ModuleLoader__.load({
  id: 'dsh-cursor-ui',
  factory(require) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    /** portal 缺失时退回就地渲染：fixed 定位本身不依赖 portal。 */
    const createPortal = ReactDOM && typeof ReactDOM.createPortal === 'function' ? ReactDOM.createPortal : null;
    const h = React.createElement;
    const { useCallback, useEffect, useLayoutEffect, useRef, useState } = React;
    /** 浮层定位用 layout effect：在浏览器绘制前算好位置，避免首帧闪现后跳变（漂移）。 */
    const useIsoLayoutEffect = typeof window !== 'undefined' && typeof useLayoutEffect === 'function' ? useLayoutEffect : useEffect;

