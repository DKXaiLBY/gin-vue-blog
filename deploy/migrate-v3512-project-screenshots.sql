-- v3.51.2 迁移: project 表加 screenshots 列(项目截图画廊)
-- 存 JSON 数组文本, 每项 {"url": "图片地址", "caption": "一句话说明"}; 没有截图的项目保持 NULL, 后端读出来是空数组
-- 开启了自动迁移(server.db-auto-migrate)的环境, 重启后端时会自己加上这一列; 这份用于手动迁移
USE gvb;
ALTER TABLE project ADD COLUMN screenshots TEXT NULL COMMENT '项目截图(JSON 数组: [{"url": "...", "caption": "..."}])' AFTER is_app;
SELECT id, name, screenshots FROM project ORDER BY sort;
