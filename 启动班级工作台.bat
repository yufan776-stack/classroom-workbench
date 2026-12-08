@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 班级工作台 · 教室同步
echo.
echo  正在启动班级工作台……
echo  第一次运行如果弹出 Windows 防火墙提示，请勾选“专用网络”并允许访问。
echo.
node server.js --open
echo.
echo  同步已停止。按任意键关闭窗口。
pause >nul
