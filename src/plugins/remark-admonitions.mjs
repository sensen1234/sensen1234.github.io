/**
 * `:::` 提示框（Admonition）语法解析。
 *
 *   :::tip
 *   内容
 *   :::
 *
 *   :::tip[自定义标题]
 *   :::tips 自定义标题        ← remark-directive 不认空格写法的标题，这里补齐
 *   :::note / info / warning / caution / danger
 *
 * 生成的 DOM 与 src/components/Admonition.astro 完全一致：
 * `.admonition.theme-admonition.alert.alert--*` + `.admonition-title` + `.admonition-content`，
 * 因此直接复用 Infima 的 `.alert` 与站点 `--alert-*` 令牌，不需要额外样式。
 */

/** 类型表与 Admonition.astro 保持一致，避免两种写法外观分叉 */
const TYPES = {
  note: {
    label: '注意',
    alert: 'alert--secondary',
    accent: '--alert-neutral-accent',
    icon: {
      viewBox: '0 0 14 16',
      d: 'M7 2.3c3.14 0 5.7 2.56 5.7 5.7s-2.56 5.7-5.7 5.7A5.71 5.71 0 0 1 1.3 8c0-3.14 2.56-5.7 5.7-5.7zM7 1C3.14 1 0 4.14 0 8s3.14 7 7 7 7-3.14 7-7-3.14-7-7-7zm1 3H6v5h2V4zm0 6H6v2h2v-2z',
    },
  },
  tip: {
    label: '提示',
    alert: 'alert--success',
    accent: '--alert-success-accent',
    icon: {
      viewBox: '0 0 12 16',
      d: 'M6.5 0C3.48 0 1 2.19 1 5c0 .92.55 2.25 1 3 1.34 2.25 1.78 2.78 2 4v1h5v-1c.22-1.22.66-1.75 2-4 .45-.75 1-2.08 1-3 0-2.81-2.48-5-5.5-5zm3.64 7.48c-.25.44-.47.8-.67 1.11-.86 1.41-1.25 2.06-1.45 3.23-.02.05-.02.11-.02.17H5c0-.06 0-.13-.02-.17-.2-1.17-.59-1.83-1.45-3.23-.2-.31-.42-.67-.67-1.11C2.44 6.78 2 5.65 2 5c0-2.2 2.02-4 4.5-4 1.22 0 2.36.42 3.22 1.19C10.55 2.94 11 3.94 11 5c0 .66-.44 1.78-.86 2.48zM4 14h5c-.23 1.14-1.3 2-2.5 2s-2.27-.86-2.5-2z',
    },
  },
  info: {
    label: '信息',
    alert: 'alert--info',
    accent: '--alert-info-accent',
    icon: {
      viewBox: '0 0 14 16',
      d: 'M7 2.3c3.14 0 5.7 2.56 5.7 5.7s-2.56 5.7-5.7 5.7A5.71 5.71 0 0 1 1.3 8c0-3.14 2.56-5.7 5.7-5.7zM7 1C3.14 1 0 4.14 0 8s3.14 7 7 7 7-3.14 7-7-3.14-7-7-7zm1 3H6v5h2V4zm0 6H6v2h2v-2z',
    },
  },
  warning: {
    label: '警告',
    alert: 'alert--warning',
    accent: '--alert-warning-accent',
    icon: {
      viewBox: '0 0 16 16',
      d: 'M8.893 1.5c-.183-.31-.52-.5-.887-.5s-.703.19-.886.5L.138 13.499a.98.98 0 0 0 0 1.001c.193.31.53.5.886.5h13.952a1 1 0 0 0 .886-.5.98.98 0 0 0 0-1L8.893 1.5zm.097 9.5H7v-2h2v2zm0-3H7V5h2v3z',
    },
  },
  caution: {
    label: '警告',
    alert: 'alert--warning',
    accent: '--alert-warning-accent',
    icon: {
      viewBox: '0 0 16 16',
      d: 'M8.893 1.5c-.183-.31-.52-.5-.887-.5s-.703.19-.886.5L.138 13.499a.98.98 0 0 0 0 1.001c.193.31.53.5.886.5h13.952a1 1 0 0 0 .886-.5.98.98 0 0 0 0-1L8.893 1.5zm.097 9.5H7v-2h2v2zm0-3H7V5h2v3z',
    },
  },
  danger: {
    label: '危险',
    alert: 'alert--danger',
    accent: '--alert-danger-accent',
    icon: {
      viewBox: '0 0 12 16',
      d: 'M5.05.31c.81 2.17.41 3.38-.52 4.31C3.55 5.67 1.98 6.45.9 7.98c-1.45 2.05-1.7 6.53 3.53 7.7-2.2-1.16-2.67-4.52-.17-7.48C6.18 5.35 9.3 5.57 9 1.5c1.5 2.6 2.7 7.5.9 10.5 1.6-1.3 2-4 1-6.5C12.5 8.5 13 15 6.5 16c-5.5 0-8.5-5-5.5-9.5C2 4.5 4.5 3.5 5.05.31z',
    },
  },
};

/** 别名：写错常见复数/近义词也按就近的类型渲染 */
const ALIASES = {
  tips: 'tip',
  hint: 'tip',
  warn: 'warning',
  error: 'danger',
  important: 'info',
  secondary: 'note',
};

const OPENING = /^:::[ \t]*([a-zA-Z][\w-]*)/;

/** 只往这些块级节点里继续找嵌套提示框，避免遍历行内节点 */
const CONTAINERS = new Set([
  'root',
  'blockquote',
  'list',
  'listItem',
  'containerDirective',
  'footnoteDefinition',
  'mdxJsxFlowElement',
]);

function resolveType(name) {
  const key = name.toLowerCase();
  const type = TYPES[key] ? key : ALIASES[key];
  return type ? { type, ...TYPES[type] } : null;
}

function flatten(node) {
  if (typeof node.value === 'string') return node.value;
  if (!Array.isArray(node.children)) return '';
  return node.children.map(flatten).join('');
}

/** mdast 没有通用元素类型，借 blockquote 承载子节点，再用 hName 换成目标标签 */
function element(tagName, properties, children) {
  return {
    type: 'blockquote',
    data: { hName: tagName, hProperties: properties },
    children,
  };
}

function isFence(node) {
  return node?.type === 'paragraph' && /^:::[ \t]*$/.test(flatten(node).trim());
}

/**
 * 识别 remark-directive 没能解析成容器的开头行，
 * 主要是 `:::tip 标题` 这种标题不带方括号的写法。
 */
function readOpening(node) {
  if (node.type !== 'paragraph' || !Array.isArray(node.children) || node.children.length === 0) return null;

  const text = flatten(node);
  const match = OPENING.exec(text);
  if (!match) return null;

  const config = resolveType(match[1]);
  if (!config) return null;

  const rest = text.slice(match[0].length);
  const lineEnd = rest.indexOf('\n');
  const titleText = (lineEnd === -1 ? rest : rest.slice(0, lineEnd)).trim();
  const lines = lineEnd === -1 ? [] : rest.slice(lineEnd + 1).split('\n');

  // 中间没有空行时，正文与闭合行会和开头挤在同一段里，这里就地切开
  const closeAt = lines.findIndex((line) => /^[ \t]*:::[ \t]*$/.test(line));
  const innerText = (closeAt === -1 ? lines : lines.slice(0, closeAt)).join('\n').trim();
  const tailText = (closeAt === -1 ? [] : lines.slice(closeAt + 1)).join('\n').trim();

  return {
    config,
    closed: closeAt !== -1,
    title: titleText ? [{ type: 'text', value: titleText }] : [],
    leading: innerText ? [{ type: 'paragraph', children: [{ type: 'text', value: innerText }] }] : [],
    tail: tailText ? [{ type: 'paragraph', children: [{ type: 'text', value: tailText }] }] : [],
  };
}

function buildAdmonition(config, titleChildren, contentChildren) {
  const title = element(
    'div',
    { className: ['admonition-title'] },
    [
      element('span', { className: ['admonition-icon'], 'aria-hidden': 'true' }, [
        element('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: config.icon.viewBox, width: 24, height: 24 }, [
          element('path', { 'fill-rule': 'evenodd', d: config.icon.d }, []),
        ]),
      ]),
      ...(titleChildren.length > 0 ? titleChildren : [{ type: 'text', value: config.label }]),
    ],
  );

  const label = titleChildren.map(flatten).join('').trim() || config.label;

  return element(
    'div',
    {
      role: 'note',
      'aria-label': label,
      className: [
        'admonition',
        `admonition-type-${config.type}`,
        'theme-admonition',
        `theme-admonition-${config.type}`,
        'alert',
        config.alert,
      ],
      style: `--admonition-color: var(${config.accent})`,
    },
    [title, element('div', { className: ['admonition-content'] }, contentChildren)],
  );
}

function transform(parent) {
  if (!Array.isArray(parent.children)) return;

  const source = parent.children;
  const output = [];

  for (let index = 0; index < source.length; index += 1) {
    const node = source[index];

    // remark-directive 已解析出的容器
    if (node.type === 'containerDirective') {
      const config = resolveType(node.name);
      if (config) {
        const [first, ...rest] = node.children;
        const hasLabel = first?.type === 'paragraph' && first.data?.directiveLabel;
        output.push(buildAdmonition(config, hasLabel ? first.children : [], hasLabel ? rest : node.children));
        continue;
      }
    }

    const opening = readOpening(node);
    if (opening) {
      const content = [...opening.leading];

      // 闭合行就在同一段里：提示框到此结束，其后的文字照常输出
      if (opening.closed) {
        output.push(buildAdmonition(opening.config, opening.title, content), ...opening.tail);
        continue;
      }

      let cursor = index + 1;
      while (cursor < source.length && !isFence(source[cursor])) {
        content.push(source[cursor]);
        cursor += 1;
      }
      index = Math.min(cursor, source.length - 1);
      output.push(buildAdmonition(opening.config, opening.title, content));
      continue;
    }

    output.push(node);
  }

  parent.children = output;

  for (const child of parent.children) {
    if (CONTAINERS.has(child.type)) transform(child);
  }
}

export default function remarkAdmonitions() {
  return (tree) => {
    transform(tree);
  };
}
