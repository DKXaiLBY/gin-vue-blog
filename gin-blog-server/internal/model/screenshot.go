package model

import (
	"database/sql/driver"
	"encoding/json"
	"fmt"
	"log/slog"
	"strings"
	"unicode/utf8"
)

// ProjectScreenshot 项目的一张真实界面截图。
// Caption 用一句话告诉读者这张图该看什么; 没写的话前台用项目名当替代文字。
type ProjectScreenshot struct {
	URL     string `json:"url"`
	Caption string `json:"caption"`
}

// ScreenshotList 项目截图列表: 数据库里存 JSON 数组文本, 接口上直接是数组。
type ScreenshotList []ProjectScreenshot

const (
	// MaxProjectScreenshots 单个项目最多几张截图。项目数量很少, 上限只用来挡误操作和畸形请求。
	MaxProjectScreenshots = 12
	// maxScreenshotURLLen 图片地址长度上限, 超出的整项丢弃(截断的地址是坏链接)
	maxScreenshotURLLen = 500
	// maxScreenshotCaption 说明文字上限, 超出的裁掉
	maxScreenshotCaption = 100
)

// Value 写库: 空列表写成 [], 不留 NULL
func (l ScreenshotList) Value() (driver.Value, error) {
	if len(l) == 0 {
		return "[]", nil
	}
	return json.Marshal(l)
}

// Scan 读库。一条数据损坏不应该让整个项目列表接口失败:
// 解析不了就按没有截图处理并留一条日志。
func (l *ScreenshotList) Scan(src any) error {
	*l = ScreenshotList{}
	var raw []byte
	switch v := src.(type) {
	case nil:
		return nil
	case []byte:
		raw = v
	case string:
		raw = []byte(v)
	default:
		return fmt.Errorf("project.screenshots: 不支持的列类型 %T", src)
	}
	if len(strings.TrimSpace(string(raw))) == 0 {
		return nil
	}
	if err := json.Unmarshal(raw, l); err != nil {
		slog.Warn("project.screenshots 不是合法的 JSON, 已按无截图处理", "err", err)
		*l = ScreenshotList{}
		return nil
	}
	if *l == nil {
		*l = ScreenshotList{}
	}
	return nil
}

// NormalizeScreenshots 去掉没填地址的项并裁到上限:
// 后台表单删到一半就保存, 也不会把空项存进库。
func NormalizeScreenshots(list ScreenshotList) ScreenshotList {
	out := make(ScreenshotList, 0, len(list))
	for _, shot := range list {
		url := strings.TrimSpace(shot.URL)
		if url == "" || utf8.RuneCountInString(url) > maxScreenshotURLLen {
			continue
		}
		if len(out) == MaxProjectScreenshots {
			break
		}
		out = append(out, ProjectScreenshot{
			URL:     url,
			Caption: truncateRunes(strings.TrimSpace(shot.Caption), maxScreenshotCaption),
		})
	}
	return out
}

func truncateRunes(s string, limit int) string {
	if utf8.RuneCountInString(s) <= limit {
		return s
	}
	return string([]rune(s)[:limit])
}
