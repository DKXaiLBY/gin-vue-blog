package model

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestNormalizeScreenshots(t *testing.T) {
	got := NormalizeScreenshots(ScreenshotList{
		{URL: "  /projects/blog/terminal.jpg  ", Caption: "  首页终端  "},
		{URL: "   ", Caption: "没填地址的项"},
		{URL: "/" + strings.Repeat("a", maxScreenshotURLLen), Caption: "地址超长, 整项丢弃"},
		{URL: "/b.jpg", Caption: strings.Repeat("长", maxScreenshotCaption+20)},
	})
	require.Len(t, got, 2)
	assert.Equal(t, "/projects/blog/terminal.jpg", got[0].URL)
	assert.Equal(t, "首页终端", got[0].Caption)
	assert.Equal(t, "/b.jpg", got[1].URL)
	assert.Equal(t, maxScreenshotCaption, len([]rune(got[1].Caption)))

	many := make(ScreenshotList, MaxProjectScreenshots+3)
	for i := range many {
		many[i] = ProjectScreenshot{URL: "/a.jpg"}
	}
	assert.Len(t, NormalizeScreenshots(many), MaxProjectScreenshots)

	// 空输入得到空列表而不是 nil, JSON 输出才是 [] 而不是 null
	assert.NotNil(t, NormalizeScreenshots(nil))
}

func TestScreenshotListScan(t *testing.T) {
	cases := []struct {
		name string
		raw  any
		want ScreenshotList
	}{
		{"列是 NULL", nil, ScreenshotList{}},
		{"空字符串", "", ScreenshotList{}},
		{"JSON null", "null", ScreenshotList{}},
		{"合法数组", `[{"url":"/a.jpg","caption":"甲"}]`, ScreenshotList{{URL: "/a.jpg", Caption: "甲"}}},
		{"字节形式", []byte(`[{"url":"/b.jpg","caption":""}]`), ScreenshotList{{URL: "/b.jpg"}}},
		{"损坏内容", "not json", ScreenshotList{}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var got ScreenshotList
			require.NoError(t, got.Scan(c.raw))
			// 每种情况都是非 nil 的列表
			assert.NotNil(t, got)
			assert.Equal(t, c.want, got)
		})
	}

	// 只有类型不支持才报错
	var got ScreenshotList
	assert.Error(t, got.Scan(123))
}

func TestScreenshotListValue(t *testing.T) {
	v, err := ScreenshotList(nil).Value()
	require.NoError(t, err)
	assert.Equal(t, "[]", v)

	v, err = ScreenshotList{{URL: "/a.jpg", Caption: "甲"}}.Value()
	require.NoError(t, err)
	assert.JSONEq(t, `[{"url":"/a.jpg","caption":"甲"}]`, string(v.([]byte)))
}

func TestProjectScreenshotsRoundTrip(t *testing.T) {
	db := initDB()
	require.NoError(t, db.AutoMigrate(&Project{}))
	shots := ScreenshotList{
		{URL: "/projects/blog/terminal.jpg", Caption: "首页终端"},
		{URL: "https://example.com/a.png", Caption: ""},
	}

	// 新建: 截图落库, 读出来一致
	created, err := SaveOrUpdateProject(db, 0, "博客", "/covers/blog.svg", "", "", "简介", "Vue3", 1, false, shots)
	require.NoError(t, err)
	var got Project
	require.NoError(t, db.First(&got, created.ID).Error)
	assert.Equal(t, shots, got.Screenshots)

	// 接口输出是数组, 不是一串 JSON 文本
	out, err := json.Marshal(got)
	require.NoError(t, err)
	assert.Contains(t, string(out), `"screenshots":[{"url":"/projects/blog/terminal.jpg","caption":"首页终端"}`)

	// 编辑时把截图全删掉保存: 空列表也要真的写库, 不能被当成零值跳过
	_, err = SaveOrUpdateProject(db, created.ID, "博客", "/covers/blog.svg", "", "", "简介", "Vue3", 1, false, nil)
	require.NoError(t, err)
	require.NoError(t, db.First(&got, created.ID).Error)
	assert.NotNil(t, got.Screenshots)
	assert.Empty(t, got.Screenshots)
}

func TestProjectWithoutScreenshotsIsArray(t *testing.T) {
	db := initDB()
	require.NoError(t, db.AutoMigrate(&Project{}))

	created, err := SaveOrUpdateProject(db, 0, "没有截图", "", "", "", "", "Go", 0, false, nil)
	require.NoError(t, err)

	var got Project
	require.NoError(t, db.First(&got, created.ID).Error)
	out, err := json.Marshal(got)
	require.NoError(t, err)
	// 前端拿到 [] 就不用到处判 null
	assert.Contains(t, string(out), `"screenshots":[]`)
}
