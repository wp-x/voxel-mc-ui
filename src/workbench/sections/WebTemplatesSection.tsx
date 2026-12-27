import React, { useMemo, useRef, useState } from "react";
import {
  ArticleHeader,
  AuthorBioCard,
  BentoFeatureGrid,
  BlogPostGrid,
  CalloutBlock,
  CommentCard,
  FeatureCard,
  HeroBanner,
  MC_BIOME_THEMES,
  McStoneButton,
  McUiProvider,
  NewsletterCtaBox,
  PixelBadge,
  PixelCardFrame,
  PixelCodeBlock,
  PixelEmptyState,
  PixelIcon,
  PixelIllustration,
  PixelPagination,
  PixelProse,
  PixelToastProvider,
  PixelToc,
  PostCard,
  PostPrevNextNav,
  PricingPlanCard,
  ReadingProgressBar,
  SegmentedControl,
  SiteFooter,
  SiteNavbar,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  BiomeThemeId,
  BuiltInIllustrationName,
  CommentCardProps,
  SiteFooterColumn,
  TocItem,
} from "../../lib";
import { SectionHeader } from "../SectionHeader";

type TemplateKind = "article" | "landing" | "blog_home";
type PreviewThemeId = Extract<BiomeThemeId, "parchment" | "sandstone" | "dawn" | "hidden">;
type ArchiveCategory = "all" | "架构设计" | "设计系统" | "性能优化" | "工程实践" | "empty_demo";

const PREVIEW_THEMES: Array<{
  id: PreviewThemeId;
  label: string;
  mode: "light" | "dark";
}> = [
  { id: "parchment", label: "☀ 书卷羊皮纸", mode: "light" },
  { id: "sandstone", label: "☀ 晴昼砂岩", mode: "light" },
  { id: "dawn", label: "☾ 通用晨光", mode: "dark" },
  { id: "hidden", label: "☾ 紫金秘境", mode: "dark" },
];

const ARTICLE_TOC_ITEMS: TocItem[] = [
  { id: "sec-architecture", text: "一、为什么像素风也能适合长文阅读", level: 2 },
  { id: "sec-tokens", text: "二、双模语义令牌与日夜间对比度", level: 2 },
  { id: "sec-css-isolation", text: "三、零 JS 排版层与 Tailwind Preflight 共存", level: 2 },
  { id: "sec-code", text: "四、Next.js App Router 最小接入示例", level: 2 },
  { id: "sec-benchmark", text: "五、主流渲染方案对比", level: 2 },
  { id: "sec-checklist", text: "六、上线前无障碍与排版检查清单", level: 2 },
];

const SAMPLE_ARTICLE_CODE = `// src/app/layout.tsx — Server Component 友好
import "voxel-mc-ui/styles.css";
import "voxel-mc-ui/prose.css";
import { McUiProvider } from "voxel-mc-ui/web";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" data-mc-theme="parchment" suppressHydrationWarning>
      <body>
        <McUiProvider preset="blog" persistThemeKey="site-theme">
          {children}
        </McUiProvider>
      </body>
    </html>
  );
}`;

const FOOTER_COLUMNS: SiteFooterColumn[] = [
  {
    title: "产品与文档",
    links: [
      { label: "设计令牌规范" },
      { label: "博客排版指南" },
      { label: "官网组件套件" },
      { label: "更新日志 v3.0" },
    ],
  },
  {
    title: "框架生态",
    links: [
      { label: "Next.js App Router" },
      { label: "Astro 静态博客" },
      { label: "Tailwind Preset" },
      { label: "MDX 组件映射" },
    ],
  },
  {
    title: "社区",
    links: [
      { label: "GitHub 仓库", external: true },
      { label: "示例展示馆" },
      { label: "RSS 订阅源" },
      { label: "贡献指南" },
    ],
  },
];

interface SamplePost {
  id: string;
  title: string;
  excerpt: string;
  category: Exclude<ArchiveCategory, "all">;
  publishedAt: string;
  readingTime: string;
  tags: string[];
  gradient: string;
  icon: "web_quill_ink" | "site_palette_theme" | "dev_terminal_window" | "site_bolt_fast" | "social_plant_sprout" | "block_crafting_table";
  cover?: BuiltInIllustrationName;
}

const SAMPLE_POSTS: SamplePost[] = [
  {
    id: "p1",
    title: "用 CSS 变量与 color-mix() 构建日夜间无缝切换的设计系统",
    excerpt:
      "不再手写两套割裂的主题样式表。本文拆解如何以 14 组核心语义变量驱动羊皮纸、砂岩与 5 套夜间生态皮肤，并在 SSG 水合阶段保持零闪烁。",
    category: "设计系统",
    publishedAt: "2026-12-18",
    readingTime: "8 分钟",
    tags: ["Tokens", "CSS", "Theme"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-top) 0%, var(--mc-accent) 160%)",
    icon: "site_palette_theme",
    cover: "banner_digital_garden",
  },
  {
    id: "p2",
    title: "在 Next.js 15 App Router 中安全封装像素风交互组件",
    excerpt:
      "分析 React Server Components 边界、portalHost 主题继承与 localStorage 主题持久化策略，确保客户端音效与弹窗不触发 Hydration Mismatch。",
    category: "架构设计",
    publishedAt: "2026-12-12",
    readingTime: "10 分钟",
    tags: ["Next.js", "RSC", "SSR"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-mid) 0%, var(--mc-cyan) 165%)",
    icon: "dev_terminal_window",
    cover: "hero_voxel_workshop",
  },
  {
    id: "p3",
    title: "零 JS 静态博客实战：Astro + prose.css 打造极致首屏",
    excerpt:
      "无需加载任何 React 运行时，仅引入 styles.css 与 prose.css 即可为 Markdown 文章赋予首字下沉、菱形锚点、复古引用块与自适应宽表格。",
    category: "性能优化",
    publishedAt: "2026-12-05",
    readingTime: "6 分钟",
    tags: ["Astro", "Zero-JS", "LCP"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-bot) 0%, var(--mc-green) 165%)",
    icon: "site_bolt_fast",
    cover: "banner_scholar_library",
  },
  {
    id: "p4",
    title: "平衡 4fps 复古感与 60fps 现代手感：混合帧率动画法则",
    excerpt:
      "为何有些像素风网页看起来生硬卡顿？答案在于把阶梯动画限定在跑马灯与骨架屏，而把位移、缩放与滚动进度交给阻尼弹簧曲线。",
    category: "设计系统",
    publishedAt: "2026-11-28",
    readingTime: "7 分钟",
    tags: ["Motion", "Spring", "UX"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-top) 0%, var(--mc-purple) 165%)",
    icon: "social_plant_sprout",
    cover: "banner_boss_sanctum",
  },
  {
    id: "p5",
    title: "摆脱 Tailwind Preflight 冲突的组件库样式隔离实践",
    excerpt:
      "当设计规范遇上 Tailwind v3/v4 全局 reset，标题字号、列表圆点和表格边框最容易失真。通过 preset 映射与显式作用域彻底根治。",
    category: "工程实践",
    publishedAt: "2026-11-20",
    readingTime: "5 分钟",
    tags: ["Tailwind", "CSS", "DX"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-mid) 0%, var(--mc-gold) 165%)",
    icon: "web_quill_ink",
    cover: "banner_scholar_library",
  },
  {
    id: "p6",
    title: "用 ResizeObserver 计算 45° 斜切八角边框的整数顶点",
    excerpt:
      "纯 CSS 边框图在响应式宽度下会被拉扁变形。本文展示如何用轻量级 SVG 路径生成任意尺寸下都锐利清晰的像素斜切牌匾。",
    category: "工程实践",
    publishedAt: "2026-11-11",
    readingTime: "9 分钟",
    tags: ["SVG", "Geometry", "UI"],
    gradient: "linear-gradient(135deg, var(--mc-plaque-bot) 0%, var(--mc-accent) 165%)",
    icon: "block_crafting_table",
    cover: "hero_voxel_workshop",
  },
];

const ARCHIVE_TIMELINE = [
  { title: "从游戏 HUD 到博客排版：VoxelMC v3.0 演进复盘", date: "2026-11-02", category: "架构设计" as const, time: "11 分钟" },
  { title: "程序化 Web Audio 音效合成：18 种零体积反馈音", date: "2026-10-24", category: "工程实践" as const, time: "8 分钟" },
  { title: "为高对比度与减弱动效用户设计无障碍焦点环", date: "2026-10-15", category: "设计系统" as const, time: "6 分钟" },
  { title: "静态站点图片懒加载与像素画 Crisp Scaling 技巧", date: "2026-10-03", category: "性能优化" as const, time: "4 分钟" },
  { title: "搭建可复用的 MDX 语义 Callout 与代码高亮管线", date: "2026-09-21", category: "工程实践" as const, time: "7 分钟" },
];

const BrandLogo: React.FC<{ label?: string }> = ({ label = "VoxelPress" }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
    <span
      aria-hidden="true"
      style={{
        width: 28,
        height: 28,
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
        border: "2px solid var(--mc-plaque-border)",
        boxShadow: "inset 1px 1px 0 var(--mc-plaque-bevel-light)",
      }}
    >
      <PixelIcon name="web_quill_ink" size={18} />
    </span>
    <span style={{ fontSize: 15, fontWeight: 900, letterSpacing: "0.02em" }}>{label}</span>
  </span>
);

/* ==========================================================================
   Template 1: Technical Blog Article Page
   ========================================================================== */

const ArticleTemplatePreview: React.FC = () => {
  const { push } = usePixelToast();
  const articleRef = useRef<HTMLDivElement | null>(null);
  const [activeTocId, setActiveTocId] = useState("sec-architecture");
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({ c1: true });

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const comments: CommentCardProps[] = [
    {
      author: "林知夏",
      roleBadge: "架构师",
      avatarIcon: "avatar_alchemist",
      createdAt: "2026-12-20 14:22",
      content:
        "把跑马灯限制在 4fps、把阅读进度和弹簧留给 60fps 这个原则非常实用！我们在文档站切换羊皮纸模式后，长篇阅读眼睛舒服了很多。",
      likes: 18 + (likedIds.c1 ? 1 : 0),
      liked: Boolean(likedIds.c1),
      onLike: () => toggleLike("c1"),
      onReply: () =>
        push({
          variant: "standard",
          title: "已准备回复「林知夏」",
          subtitle: "此处演示交互回调，可接入任意评论后端",
          durationMs: 2200,
        }),
      replies: [
        {
          author: "陈默",
          roleBadge: "作者",
          avatarIcon: "avatar_scholar",
          createdAt: "2026-12-20 15:08",
          content:
            "感谢反馈！另外建议把 `data-mc-theme` 写在 `<html>` 上并搭配 `persistThemeKey`，这样 SSR 刷新时也能稳稳保持阅读偏好。",
          likes: 9 + (likedIds.c2 ? 1 : 0),
          liked: Boolean(likedIds.c2),
          onLike: () => toggleLike("c2"),
        },
      ],
    },
    {
      author: "周远",
      avatarIcon: "avatar_owl",
      createdAt: "2026-12-21 09:45",
      content:
        "请问 `prose.css` 单独给 Astro 静态博客用的时候，表格在手机端会溢出吗？",
      likes: 5 + (likedIds.c3 ? 1 : 0),
      liked: Boolean(likedIds.c3),
      onLike: () => toggleLike("c3"),
      replies: [
        {
          author: "陈默",
          roleBadge: "作者",
          avatarIcon: "avatar_scholar",
          createdAt: "2026-12-21 10:12",
          content:
            "在 `createMcMdxComponents()` 中表格已经自动包了 `overflow-x: auto` 外层容器；纯静态 HTML 也可以直接加 `.mc-table-scroll`。",
          likes: 7 + (likedIds.c4 ? 1 : 0),
          liked: Boolean(likedIds.c4),
          onLike: () => toggleLike("c4"),
        },
      ],
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <SiteNavbar
        sticky={false}
        brand={<BrandLogo label="VoxelPress" />}
        showThemeToggle
        themeToggleMode="picker"
        links={[
          { label: "技术专栏", active: true },
          { label: "设计系统" },
          { label: "归档" },
          { label: "关于" },
        ]}
        cta={{
          label: "订阅 RSS",
          icon: "web_rss_beacon",
          onClick: () =>
            push({
              variant: "standard",
              title: "已复制 RSS 订阅地址",
              subtitle: "https://example.com/feed.xml",
              durationMs: 2200,
            }),
        }}
      />

      <ReadingProgressBar
        position="sticky"
        top={0}
        targetRef={articleRef}
        height={6}
        segments={28}
        showPercentage
      />

      <div style={{ maxWidth: 1120, width: "100%", margin: "0 auto", padding: "36px 24px 56px" }}>
        <ArticleHeader
          category="工程实践"
          title="构建兼容日夜间阅读的像素风内容站：从令牌架构到零 JS 排版"
          subtitle="如何让富有辨识度的几何像素美学同时服务于 5,000 字长篇技术博客、产品官网与现代 SSR 框架？"
          author={{
            name: "陈默",
            role: "设计系统工程师 · Pixel Atelier",
            avatarIcon: "avatar_scholar",
          }}
          publishedAt="2026-12-20"
          updatedAt="2026-12-24"
          readingTime="8 分钟阅读"
          wordCount={3420}
          tags={["设计系统", "MDX", "SSR", "无障碍"]}
          onTagClick={(tag) =>
            push({
              variant: "standard",
              title: `筛选标签：#${tag}`,
              durationMs: 1800,
            })
          }
          coverSlot={
            <PixelIllustration
              name="banner_scholar_library"
              badge="16:9 HD · SCHOLAR STUDY"
              aspectRatio="16 / 7"
            />
          }
        />

        {/* Responsive 2-column article + sticky TOC */}
        <div ref={articleRef} className="wb-article-layout" style={{ marginTop: 32 }}>
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 36 }}>
            <PixelProse dropCap maxWidth="100%">
              <p>
                很多团队在尝试为博客或产品官网引入复古像素风格时，往往会在第一周就遇到同一个困境：
                <strong>卡片边框和按钮看起来很惊艳，但读不到三段正文眼睛就开始发酸。</strong>
                问题的根源从来不是斜切角或像素图标本身，而是把高对比度的暗黑游戏 HUD 直接照搬到了长篇文本阅读场景。
              </p>

              <h2 id="sec-architecture">一、为什么像素风也能适合长文阅读</h2>
              <p>
                我们把界面职责拆分成清晰的<mark>装饰层</mark>与<mark>阅读层</mark>：
                装饰层保留 45° 斜切角、双线缺角边框与微妙的 135° 受光斜面；阅读层则严格遵循 1.82 倍行高、
                <code>72ch</code> 舒适行宽以及无重阴影的清晰字重层级。快捷键 <kbd>⌘</kbd> + <kbd>K</kbd> 唤出检索时，
                焦点框依旧保持清晰可见的像素虚线轮廓。
              </p>

              <blockquote>
                好的复古设计语言应该像精装工具书：封面充满辨识度，而翻开内页后的每一个段落、注释和代码块都令人只想安静地读下去。
              </blockquote>

              <h2 id="sec-tokens">二、双模语义令牌与日夜间对比度</h2>
              <p>
                在 <code>voxel-mc-ui</code> v3.0 中，所有 Web 与博客组件不再硬编码任何暗色背景或纯白文字，
                而是统一消费 <code>--mc-bg-canvas</code>、<code>--mc-card-bg</code>、<code>--mc-text-secondary</code> 与{" "}
                <code>--mc-accent</code>。只要切换根节点属性，就能在暖色调的<strong>书卷羊皮纸（parchment）</strong>、
                清爽的<strong>晴昼砂岩（sandstone）</strong>以及 5 套夜间生态皮肤间瞬间切换。
              </p>

              <CalloutBlock variant="tip" title="阅读体验建议">
                博客类站点推荐使用 <code>{"<McUiProvider preset=\"blog\" />"}</code>，默认开启柔和的羊皮纸主题并将界面音效设为静音，
                同时保留右上角 <code>McThemeToggle</code> 供读者按喜好切回夜间秘境模式。
              </CalloutBlock>

              <h2 id="sec-css-isolation">三、零 JS 排版层与 Tailwind Preflight 共存</h2>
              <p>
                对于 Astro、Hugo、Hexo 或传统静态站点而言，引入整套 React 运行时并不划算。为此我们将排版规则独立抽取为{" "}
                <code>prose.css</code>，所有选择器均限定在 <code>.mc-prose</code> 作用域内，不会污染外部容器，也不受 Tailwind Preflight
                清空标题与列表样式的影响。
              </p>

              <ul>
                <li><strong>语义清晰：</strong>原生支持 <code>h2</code> 菱形锚点、引用块、行内代码与按键标签。</li>
                <li><strong>宽表格友好：</strong>自动斑马纹、清晰表头底线，窄屏下横向滚动不撑破布局。</li>
                <li><strong>主题联动：</strong>所有边框与底色均使用 <code>color-mix()</code> 与当前主题强调色实时混合。</li>
              </ul>

              <h2 id="sec-code">四、Next.js App Router 最小接入示例</h2>
              <p>
                在 Server Component 中可以直接导入样式表并渲染静态排版，仅在需要主题切换、弹窗或音频交互的子树中挂载客户端 Provider：
              </p>

              <PixelCodeBlock
                filename="src/app/layout.tsx"
                language="tsx"
                showLineNumbers
                highlightLines={[2, 3, 12, 14]}
                code={SAMPLE_ARTICLE_CODE}
              />

              <CalloutBlock variant="warning" title="避免 Hydration 警告">
                当开启 <code>persistThemeKey</code> 读取客户端 <code>localStorage</code> 时，请在 <code>{"<html>"}</code> 标签上添加{" "}
                <code>suppressHydrationWarning</code>，防止服务端与浏览器主题不一致产生控制台提示。
              </CalloutBlock>

              <h2 id="sec-benchmark">五、主流渲染方案对比</h2>
              <table>
                <thead>
                  <tr>
                    <th>接入方案</th>
                    <th>适用场景</th>
                    <th>客户端 JS 体积</th>
                    <th>日夜间切换</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>prose.css</code> 纯静态</td>
                    <td>Astro / Hugo / Hexo</td>
                    <td>0 KB</td>
                    <td>支持（仅需一行属性）</td>
                  </tr>
                  <tr>
                    <td><code>voxel-mc-ui/web</code></td>
                    <td>Next.js / MDX 博客</td>
                    <td>按需 Tree-shake</td>
                    <td>内置持久化切换器</td>
                  </tr>
                  <tr>
                    <td>全量 <code>voxel-mc-ui</code></td>
                    <td>互动工作台 / 游戏官网</td>
                    <td>完整组件 + 音效</td>
                    <td>7 套生态主题实时热切</td>
                  </tr>
                </tbody>
              </table>

              <h2 id="sec-checklist">六、上线前无障碍与排版检查清单</h2>
              <ul>
                <li>检查正文字号在桌面端不小于 <code>15px</code>，行高维持在 <code>1.7–1.9</code> 之间。</li>
                <li>同时在 <code>parchment</code> 与 <code>dawn</code> 两种主题下验证代码块与高亮文本的对比度。</li>
                <li>为长文章启用 <code>ReadingProgressBar</code> 与粘性 <code>PixelToc</code>，降低跳出率。</li>
              </ul>
            </PixelProse>

            <AuthorBioCard
              name="陈默"
              role="设计系统架构师"
              avatarIcon="hud_miner_pickaxe"
              bio="长期关注设计令牌工程、可读性排版与跨端交互组件库。业余喜欢把复古像素美学带进现代文档站与效率工具里。"
              stats={[
                { label: "专栏文章", value: 42 },
                { label: "开源组件", value: 87 },
                { label: "主题皮肤", value: "7 套" },
              ]}
              actions={
                <McStoneButton
                  size="sm"
                  variant="plaque"
                  label="关注作者"
                  onClick={() =>
                    push({
                      variant: "standard",
                      title: "已关注作者「陈默」",
                      durationMs: 2000,
                    })
                  }
                />
              }
            />

            <PostPrevNextNav
              prev={{
                category: "设计系统",
                title: "平衡 4fps 复古感与 60fps 现代手感：混合帧率动画法则",
                onClick: () => push({ variant: "standard", title: "切换至上一篇文章", durationMs: 1800 }),
              }}
              next={{
                category: "性能优化",
                title: "零 JS 静态博客实战：Astro + prose.css 打造极致首屏",
                onClick: () => push({ variant: "standard", title: "切换至下一篇文章", durationMs: 1800 }),
              }}
            />

            {/* Nested Comment Thread */}
            <section aria-label="读者评论" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: 10,
                  borderBottom: "2px solid var(--mc-divider)",
                }}
              >
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
                  读者讨论（4）
                </h3>
                <PixelBadge variant="info" size="sm">
                  支持多级楼中楼
                </PixelBadge>
              </div>
              {comments.map((comment, idx) => (
                <CommentCard key={idx} {...comment} />
              ))}
            </section>
          </div>

          {/* Right Sticky TOC */}
          <aside className="wb-article-toc-col">
            <PixelToc
              title="本文目录"
              items={ARTICLE_TOC_ITEMS}
              activeId={activeTocId}
              stickyTop={84}
              onItemClick={(item) => setActiveTocId(item.id)}
            />
          </aside>
        </div>
      </div>

      <SiteFooter
        brand={<BrandLogo label="VoxelPress" />}
        tagline="基于 VoxelMC UI v3.0 打造的开源博客与技术文档模板，兼容日间阅读与夜间沉浸。"
        columns={FOOTER_COLUMNS}
        statusText="全部系统运行正常"
        copyright="© 2026 VoxelPress Demo · MIT License"
      />
    </div>
  );
};

/* ==========================================================================
   Template 2: Product / Studio Landing Page
   ========================================================================== */

const LandingTemplatePreview: React.FC = () => {
  const { push } = usePixelToast();
  const [annual, setAnnual] = useState(true);

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <SiteNavbar
        sticky={false}
        brand={<BrandLogo label="VoxelKit Cloud" />}
        showThemeToggle
        themeToggleMode="picker"
        links={[
          { label: "核心特性", active: true },
          { label: "组件画廊" },
          { label: "方案定价" },
          { label: "文档", badge: "v3.0" },
        ]}
        cta={{
          label: "免费开始",
          icon: "sparkle",
          onClick: () =>
            push({
              variant: "title",
              title: "欢迎体验 VoxelKit v3.0",
              subtitle: "零配置即可预览 7 套主题与全站样板",
              durationMs: 2600,
            }),
        }}
      />

      <HeroBanner
        layout="split"
        eyebrow="MODERN PIXEL DESIGN SYSTEM"
        announcement={{
          badge: "NEW",
          label: "v3.0 现已发布：新增羊皮纸/砂岩日间主题与博客官网套件",
          onClick: () =>
            push({
              variant: "standard",
              title: "查看 v3.0 更新日志",
              durationMs: 2200,
            }),
        }}
        titleSegments={[
          { text: "把令人过目不忘的 " },
          { text: "像素美学", highlight: true, color: "gold" },
          { text: " 带进官网、博客与 SaaS 产品" },
        ]}
        subtitle="不再需要在「个性鲜明」与「清晰易读」之间二选一。VoxelMC UI v3.0 为你提供 87 个双主题组件、零 JS 排版样式表与完整的 SSR/RSC 工程支持。"
        primaryCta={{
          label: "立即接入项目",
          icon: "hud_diamond",
          onClick: () =>
            push({
              variant: "reward_delta",
              title: "已复制安装指令",
              rewardDelta: "pnpm add voxel-mc-ui",
              durationMs: 2400,
            }),
        }}
        secondaryCta={{
          label: "浏览组件文档",
          icon: "map_scroll",
          onClick: () =>
            push({
              variant: "standard",
              title: "正在打开文档中心",
              durationMs: 2000,
            }),
        }}
        metrics={[
          { label: "可复用组件", value: "90+", accent: "var(--mc-accent)" },
          { label: "内置像素图标", value: "184 枚", accent: "var(--mc-green)" },
          { label: "日夜间主题", value: "7 套", accent: "var(--mc-cyan)" },
          { label: "静态排版 JS", value: "0 KB", accent: "var(--mc-purple)" },
        ]}
        visual={
          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 12 }}>
            <PixelIllustration
              name="hero_voxel_workshop"
              frame="gilded"
              badge="2K VOXEL WORKSHOP"
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 14px",
                background: "var(--mc-card-bg)",
                border: "2px solid var(--mc-card-border-outer)",
                boxShadow: "var(--mc-shadow-sm)",
              }}
            >
              <PixelIllustration name="emblem_guild_crest" maxWidth={52} floatIdle />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 900, fontSize: 12.5, color: "var(--mc-text-primary)" }}>
                  $ pnpm add voxel-mc-ui
                </div>
                <div style={{ fontSize: 11, color: "var(--mc-text-muted)" }}>
                  12 套 3×3 精灵图集 · 8 套高清像素插画 · 零外部依赖
                </div>
              </div>
            </div>
          </div>
        }
      />

      {/* Bento Feature Grid (8 / 4 / 4 / 8) */}
      <section style={{ maxWidth: 1200, width: "100%", margin: "0 auto", padding: "56px 20px 32px" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: "var(--mc-accent)",
              marginBottom: 8,
            }}
          >
            BENTO ARCHITECTURE
          </div>
          <h2 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 34px)", fontWeight: 900 }}>
            为现代全栈团队准备的完整积木
          </h2>
        </div>

        <BentoFeatureGrid gap={18}>
          <FeatureCard
            colSpan={8}
            icon="web_book_open"
            badge="BLOG & MDX"
            title="开箱即用的长文阅读排版引擎"
            description="内置 ArticleHeader、PixelProse、PixelToc、ReadingProgressBar、CalloutBlock 与 createMcMdxComponents()，在羊皮纸与夜间主题下都保持清晰舒适的阅读节奏。"
            preview={
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["首字下沉", "粘性目录", "分段阅读进度", "语义 Callout", "代码行高亮", "楼中楼评论"].map((chip) => (
                  <span
                    key={chip}
                    style={{
                      padding: "4px 9px",
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: "var(--mc-text-secondary)",
                      background: "var(--mc-card-bg)",
                      border: "1.5px solid var(--mc-divider)",
                    }}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            }
          />
          <FeatureCard
            colSpan={4}
            icon="site_palette_theme"
            badge="7 THEMES"
            accent="var(--mc-green)"
            title="日间与夜间双栖皮肤"
            description="书卷羊皮纸与晴昼砂岩专为白天阅读调校，5 套夜间生态皮肤保留游戏氛围。"
            onClick={() => push({ variant: "standard", title: "点击右上角即可切换 7 套主题", durationMs: 2000 })}
          />
          <FeatureCard
            colSpan={4}
            icon="site_bolt_fast"
            badge="ZERO JS"
            accent="var(--mc-cyan)"
            title="Astro / Hugo 零 JS 友好"
            description="独立导出 styles.css 与 prose.css，无 React 也能获得像素斜切卡片与排版。"
            onClick={() => push({ variant: "standard", title: "可在 SDK 中心复制 Astro 接入代码", durationMs: 2200 })}
          />
          <FeatureCard
            colSpan={8}
            icon="dev_package_crate"
            badge="SSR / RSC / TAILWIND"
            accent="var(--mc-purple)"
            title="与 Next.js 15 和 Tailwind CSS 和平共处"
            description="导出专属 voxel-mc-ui/tailwind-preset，将间距、字体与颜色直接映射到 --mc-* CSS 变量；所有 Portal 弹窗与 Toast 自动同步隔离 Provider 的主题状态。"
            preview={
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 12,
                  color: "var(--mc-text-secondary)",
                  lineHeight: 1.6,
                }}
              >
                <div>import preset from &quot;voxel-mc-ui/tailwind-preset&quot;;</div>
                <div>export default {"{ presets: [preset], content: [...] }"};</div>
              </div>
            }
          />
        </BentoFeatureGrid>
      </section>

      {/* Pricing Section */}
      <section style={{ maxWidth: 1200, width: "100%", margin: "0 auto", padding: "36px 20px 56px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            marginBottom: 32,
            textAlign: "center",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 900 }}>
            透明简单的方案定价
          </h2>
          <SegmentedControl<"monthly" | "annual">
            size="sm"
            accent="plaque"
            value={annual ? "annual" : "monthly"}
            onChange={(v) => setAnnual(v === "annual")}
            options={[
              { value: "monthly", label: "按月付费" },
              { value: "annual", label: "按年付费（省 20%）" },
            ]}
          />
        </div>

        <div className="wb-pricing-grid">
          <PricingPlanCard
            name="独立作者版"
            price={annual ? "¥0" : "¥0"}
            period="/ 永久开源"
            description="适合个人博客、数字花园与静态文档站点。"
            features={[
              "完整 87 个核心与 Web 组件",
              "7 套内置日夜间生态主题",
              "Zero-JS prose.css 排版样式",
              "MIT 协议自由商用",
              { text: "专属企业主题定制工作坊", included: false },
            ]}
            ctaLabel="免费下载使用"
            onCtaClick={() => push({ variant: "standard", title: "已选择「独立作者版」", durationMs: 2200 })}
          />
          <PricingPlanCard
            name="工作室专业版"
            badge="最受欢迎"
            recommended
            price={annual ? "¥199" : "¥249"}
            period="/ 月 · 团队不限项目"
            description="适合需要多品牌皮肤、Figma 源码与优先支持的产品团队。"
            features={[
              "包含独立作者版全部能力",
              "Figma 变量与组件库源码",
              "3 套行业专属博客/官网样板",
              "自定义音效包与图标扩展支持",
              "团队内部技术答疑通道",
            ]}
            ctaLabel="开启 14 天试用"
            onCtaClick={() =>
              push({
                variant: "title",
                title: "已开启专业版试用演示",
                subtitle: "包含全套 Figma Token 同步指南",
                durationMs: 2400,
              })
            }
          />
          <PricingPlanCard
            name="企业定制版"
            price="按需"
            period="/ 专属报价"
            description="面向大型设计系统团队的私有化定制与无障碍审计。"
            features={[
              "专属品牌材质与图标绘制",
              "WCAG AAA 对比度专项审计",
              "Next.js / Astro 迁入护航",
              "私有化 NPM 仓库交付",
              "SLA 级别响应保障",
            ]}
            ctaLabel="联系解决方案"
            onCtaClick={() => push({ variant: "standard", title: "已打开企业咨询通道（演示）", durationMs: 2200 })}
          />
        </div>
      </section>

      <section style={{ maxWidth: 960, width: "100%", margin: "0 auto", padding: "0 20px 64px" }}>
        <NewsletterCtaBox
          badge="RELEASE DISPATCH"
          title="订阅设计系统双周刊"
          subtitle="每月两封精选邮件：分享新组件发布、像素排版实验与 CSS 工程技巧，随时可退订。"
          rssHref="#rss-demo"
          onSubscribe={async (email) => {
            push({
              variant: "reward_delta",
              title: "订阅成功",
              rewardDelta: email,
              durationMs: 2600,
            });
          }}
        />
      </section>

      <SiteFooter
        brand={<BrandLogo label="VoxelKit Cloud" />}
        tagline="连接游戏级交互手感与现代 Web 可读性的设计系统。"
        columns={FOOTER_COLUMNS}
        statusText="CDN 节点 99.98% 可用"
        copyright="© 2026 VoxelKit Demo · Built with VoxelMC UI v3.0"
      />
    </div>
  );
};

/* ==========================================================================
   Template 3: Blog Home & Digital Garden Archive
   ========================================================================== */

const BlogHomeTemplatePreview: React.FC = () => {
  const { push } = usePixelToast();
  const { resolveAsset } = useMcUi();
  const [category, setCategory] = useState<ArchiveCategory>("all");
  const [page, setPage] = useState(1);

  const filteredPosts = useMemo(() => {
    if (category === "empty_demo") return [];
    if (category === "all") return SAMPLE_POSTS;
    return SAMPLE_POSTS.filter((p) => p.category === category);
  }, [category]);

  const pagePosts = useMemo(() => {
    const start = ((page - 1) % 2) * 3;
    return category === "all" ? filteredPosts.slice(start, start + 3) : filteredPosts.slice(0, 3);
  }, [category, filteredPosts, page]);

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <SiteNavbar
        sticky={false}
        brand={<BrandLogo label="数字花园 · Garden" />}
        showSearch
        onSearchClick={() =>
          push({
            variant: "standard",
            title: "按下 ⌘K 可打开工作台全局搜索",
            durationMs: 2200,
          })
        }
        showThemeToggle
        themeToggleMode="picker"
        links={[
          { label: "首页", active: true },
          { label: "专栏" },
          { label: "笔记归档" },
          { label: "友链" },
        ]}
      />

      <div
        style={{
          maxWidth: 1160,
          width: "100%",
          margin: "0 auto",
          padding: "36px 20px 64px",
          display: "flex",
          flexDirection: "column",
          gap: 44,
        }}
      >
        {/* Featured Post */}
        <PostCard
          variant="featured"
          featuredLabel="置顶精选"
          category="设计系统"
          publishedAt="2026-12-24"
          readingTime="8 分钟阅读"
          authorName="陈默 · Pixel Atelier"
          title="构建兼容日夜间阅读的像素风内容站：从令牌架构到零 JS 排版"
          excerpt="我们把界面拆解为装饰层与阅读层，用 7 套生态主题和独立的 prose.css，让富有辨识度的几何像素美学同时适用于长篇技术文章、产品官网和静态数字花园。"
          coverSlot={
            <div style={{ position: "relative", width: "100%", height: "100%", minHeight: 260 }}>
              <img
                src={resolveAsset("/assets/illustrations/banner_digital_garden.png")}
                alt="数字花园温室"
                className="mc-pixelated"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              <span
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: 12,
                  padding: "4px 9px",
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#FFF8D8",
                  background: "rgba(12,18,20,0.82)",
                  border: "1px solid rgba(255,216,89,0.5)",
                }}
              >
                FEATURED ESSAY · 2026
              </span>
            </div>
          }
          onClick={() =>
            push({
              variant: "standard",
              title: "打开精选文章预览",
              subtitle: "可切换上方「技术博客文章页」查看完整排版",
              durationMs: 2400,
            })
          }
        />

        {/* Category Filter Tabs + BlogPostGrid */}
        <section style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingBottom: 14,
              borderBottom: "2px solid var(--mc-divider)",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
              最新文章
            </h2>
            <SegmentedControl<ArchiveCategory>
              size="sm"
              accent="plaque"
              value={category}
              onChange={(next) => {
                setCategory(next);
                setPage(1);
              }}
              options={[
                { value: "all", label: "全部" },
                { value: "设计系统", label: "设计系统" },
                { value: "架构设计", label: "架构设计" },
                { value: "性能优化", label: "性能优化" },
                { value: "工程实践", label: "工程实践" },
                { value: "empty_demo", label: "空状态 / 404" },
              ]}
            />
          </div>

          {category === "empty_demo" ? (
            <div className="wb-grid-2" style={{ gap: 18 }}>
              <PixelEmptyState
                compact
                preset="empty"
                primaryAction={{
                  label: "返回全部文章",
                  icon: "refresh",
                  onClick: () => setCategory("all"),
                }}
              />
              <PixelEmptyState
                compact
                preset="404"
                primaryAction={{
                  label: "回到数字花园首页",
                  icon: "hud_home",
                  onClick: () => setCategory("all"),
                }}
              />
            </div>
          ) : (
            <BlogPostGrid columns={3} gap={20}>
              {pagePosts.map((post) => (
                <PostCard
                  key={post.id}
                  variant="standard"
                  title={post.title}
                  excerpt={post.excerpt}
                  category={post.category}
                  publishedAt={post.publishedAt}
                  readingTime={post.readingTime}
                  tags={post.tags}
                  coverSlot={
                    post.cover ? (
                      <div style={{ position: "relative", width: "100%", height: "100%" }}>
                        <img
                          src={resolveAsset(`/assets/illustrations/${post.cover}.png`)}
                          alt={post.title}
                          className="mc-pixelated"
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            right: 8,
                            bottom: 8,
                            width: 30,
                            height: 30,
                            display: "grid",
                            placeItems: "center",
                            background: "rgba(12,18,20,0.8)",
                            border: "2px solid rgba(255,216,89,0.5)",
                          }}
                        >
                          <PixelIcon name={post.icon} size={20} />
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "grid",
                          placeItems: "center",
                          background: post.gradient,
                        }}
                      >
                        <PixelIcon name={post.icon} size={42} />
                      </div>
                    )
                  }
                  onClick={() =>
                    push({
                      variant: "standard",
                      title: post.title,
                      subtitle: `${post.category} · ${post.readingTime}`,
                      durationMs: 2200,
                    })
                  }
                />
              ))}
            </BlogPostGrid>
          )}
        </section>

        {/* Minimal Archive Timeline */}
        <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: 10,
              borderBottom: "2px solid var(--mc-divider)",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
              历史归档时间线 · 2026
            </h2>
            <span style={{ fontSize: 12, color: "var(--mc-text-muted)" }}>
              variant=&quot;minimal&quot;
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ARCHIVE_TIMELINE.map((item) => (
              <PostCard
                key={item.title}
                variant="minimal"
                title={item.title}
                publishedAt={item.date}
                category={item.category}
                readingTime={item.time}
                onClick={() =>
                  push({
                    variant: "standard",
                    title: item.title,
                    durationMs: 1800,
                  })
                }
              />
            ))}
          </div>
        </section>

        <div style={{ display: "flex", justifyContent: "center" }}>
          <PixelPagination
            page={page}
            totalPages={3}
            onPageChange={(next) => {
              setPage(next);
              push({
                variant: "standard",
                title: `切换至第 ${next} 页`,
                durationMs: 1500,
              });
            }}
            showFirstLast
          />
        </div>

        <NewsletterCtaBox
          badge="DIGITAL GARDEN"
          title="不错过下一篇笔记"
          subtitle="分享前端架构、设计令牌与像素美学实验记录，无广告、随时退订。"
          rssHref="#rss-garden"
          onSubscribe={async (email) => {
            push({
              variant: "reward_delta",
              title: "已加入花园订阅列表",
              rewardDelta: email,
              durationMs: 2400,
            });
          }}
        />
      </div>

      <SiteFooter
        brand={<BrandLogo label="数字花园 · Garden" />}
        tagline="记录工程思考、设计系统实验与长期主义写作。"
        columns={FOOTER_COLUMNS}
        copyright="© 2026 Digital Garden Demo · Powered by VoxelMC UI v3.0"
      />
    </div>
  );
};

/* ==========================================================================
   Main Exported Section
   ========================================================================== */

export const WebTemplatesSection: React.FC = () => {
  const [template, setTemplate] = useState<TemplateKind>("article");
  const [previewTheme, setPreviewTheme] = useState<PreviewThemeId>("parchment");

  const previewPreset = template === "landing" ? "web" : "blog";

  return (
    <div className="wb-stack" style={{ gap: 20 }}>
      <SectionHeader
        icon="map_scroll"
        eyebrow="10 · BLOG, WEBSITE & LANDING TEMPLATES"
        title="博客、官网与数字花园样板"
        description="基于 VoxelMC UI v3.0 的 20 个全新 Web 与博客组件打造 3 套完整页面级样板。使用下方隔离预览主题切换器，可在不改变外层工作台对比度的前提下，实时对比日间阅读（羊皮纸 / 砂岩）与夜间沉浸（晨光 / 紫金秘境）效果。"
        badgeText="3 TEMPLATES · DAYLIGHT & NIGHT"
      />

      {/* Top Control Bar */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13 }}>
              样板视图与隔离预览主题控制台
            </span>
            <PixelBadge variant="info" size="sm">
              syncDocumentRoot=false
            </PixelBadge>
          </div>
        }
      >
        <div
          className="wb-row"
          style={{ justifyContent: "space-between", alignItems: "center", gap: 14 }}
        >
          <div className="wb-stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: "var(--mc-text-muted)" }}>
              切换页面样板
            </span>
            <SegmentedControl<TemplateKind>
              size="sm"
              accent="plaque"
              value={template}
              onChange={setTemplate}
              options={[
                { value: "article", label: "技术博客文章页" },
                { value: "landing", label: "官网落地页 (Landing)" },
                { value: "blog_home", label: "博客首页与归档" },
              ]}
            />
          </div>

          <div className="wb-stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: "var(--mc-text-muted)" }}>
              隔离预览主题（不影响外层工作台）
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              {PREVIEW_THEMES.map((item) => {
                const active = previewTheme === item.id;
                const spec = MC_BIOME_THEMES[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="wb-biome-pill mc-focusable"
                    data-active={active ? "true" : "false"}
                    aria-pressed={active}
                    onClick={() => setPreviewTheme(item.id)}
                  >
                    <span
                      className="wb-biome-dot"
                      style={{ background: spec.accent }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* Isolated Live Template Preview */}
      <div className="wb-template-frame">
        <McUiProvider
          syncDocumentRoot={false}
          preset={previewPreset}
          theme={previewTheme}
          style={{
            background: "var(--mc-bg-ambient)",
            color: "var(--mc-text-primary)",
          }}
          onThemeChange={(next) => {
            if (
              next === "parchment" ||
              next === "sandstone" ||
              next === "dawn" ||
              next === "hidden"
            ) {
              setPreviewTheme(next);
            }
          }}
        >
          <PixelToastProvider position="bottom-right" maxVisible={2}>
            {template === "article" && <ArticleTemplatePreview />}
            {template === "landing" && <LandingTemplatePreview />}
            {template === "blog_home" && <BlogHomeTemplatePreview />}
          </PixelToastProvider>
        </McUiProvider>
      </div>
    </div>
  );
};
