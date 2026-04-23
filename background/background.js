const LATEX_TO_MATHML = {
    '\\alpha': '<mi>&#x3B1;</mi>',
    '\\beta': '<mi>&#x3B2;</mi>',
    '\\gamma': '<mi>&#x3B3;</mi>',
    '\\delta': '<mi>&#x3B4;</mi>',
    '\\epsilon': '<mi>&#x3B5;</mi>',
    '\\varepsilon': '<mi>&#x25B;</mi>',
    '\\zeta': '<mi>&#x3B6;</mi>',
    '\\eta': '<mi>&#x3B7;</mi>',
    '\\theta': '<mi>&#x3B8;</mi>',
    '\\vartheta': '<mi>&#x3D1;</mi>',
    '\\iota': '<mi>&#x3B9;</mi>',
    '\\kappa': '<mi>&#x3BA;</mi>',
    '\\lambda': '<mi>&#x3BB;</mi>',
    '\\mu': '<mi>&#x3BC;</mi>',
    '\\nu': '<mi>&#x3BD;</mi>',
    '\\xi': '<mi>&#x3BE;</mi>',
    '\\pi': '<mi>&#x3C0;</mi>',
    '\\varpi': '<mi>&#x3D6;</mi>',
    '\\rho': '<mi>&#x3C1;</mi>',
    '\\varrho': '<mi>&#x3F1;</mi>',
    '\\sigma': '<mi>&#x3C3;</mi>',
    '\\varsigma': '<mi>&#x3C2;</mi>',
    '\\tau': '<mi>&#x3C4;</mi>',
    '\\upsilon': '<mi>&#x3C5;</mi>',
    '\\phi': '<mi>&#x3C6;</mi>',
    '\\varphi': '<mi>&#x3D5;</mi>',
    '\\chi': '<mi>&#x3C7;</mi>',
    '\\psi': '<mi>&#x3C8;</mi>',
    '\\omega': '<mi>&#x3C9;</mi>',
    '\\Gamma': '<mi>&#x393;</mi>',
    '\\Delta': '<mi>&#x394;</mi>',
    '\\Theta': '<mi>&#x398;</mi>',
    '\\Lambda': '<mi>&#x39B;</mi>',
    '\\Xi': '<mi>&#x39E;</mi>',
    '\\Pi': '<mi>&#x3A0;</mi>',
    '\\Sigma': '<mi>&#x3A3;</mi>',
    '\\Phi': '<mi>&#x3A6;</mi>',
    '\\Psi': '<mi>&#x3A8;</mi>',
    '\\Omega': '<mi>&#x3A9;</mi>',
    '\\infty': '<mi>&#x221E;</mi>',
    '\\partial': '<mi>&#x2202;</mi>',
    '\\nabla': '<mi>&#x2207;</mi>',
    '\\forall': '<mi>&#x2200;</mi>',
    '\\exists': '<mi>&#x2203;</mi>',
    '\\neg': '<mi>&#xAC;</mi>',
    '\\land': '<mi>&#x2227;</mi>',
    '\\lor': '<mi>&#x2228;</mi>',
    '\\Rightarrow': '<mi>&#x21D2;</mi>',
    '\\Leftarrow': '<mi>&#x21D0;</mi>',
    '\\Leftrightarrow': '<mi>&#x21D4;</mi>',
    '\\rightarrow': '<mi>&#x2192;</mi>',
    '\\leftarrow': '<mi>&#x2190;</mi>',
    '\\leftrightarrow': '<mi>&#x2194;</mi>',
    '\\to': '<mi>&#x2192;</mi>',
    '\\mapsto': '<mi>&#x21A6;</mi>',
    '\\leq': '<mi>&#x2264;</mi>',
    '\\geq': '<mi>&#x2265;</mi>',
    '\\neq': '<mi>&#x2260;</mi>',
    '\\approx': '<mi>&#x2248;</mi>',
    '\\equiv': '<mi>&#x2261;</mi>',
    '\\times': '<mi>&#xD7;</mi>',
    '\\div': '<mi>&#xF7;</mi>',
    '\\pm': '<mi>&#xB1;</mi>',
    '\\cdot': '<mi>&#x22C5;</mi>',
    '\\circ': '<mi>&#x2218;</mi>',
    '\\oplus': '<mi>&#x2295;</mi>',
    '\\otimes': '<mi>&#x2297;</mi>',
    '\\sum': '<mo>&#x2211;</mo>',
    '\\prod': '<mo>&#x220F;</mo>',
    '\\coprod': '<mo>&#x2210;</mo>',
    '\\int': '<mo>&#x222B;</mo>',
    '\\iint': '<mo>&#x222C;</mo>',
    '\\iiint': '<mo>&#x222D;</mo>',
    '\\oint': '<mo>&#x222E;</mo>',
    '\\lim': '<mi>lim</mi>',
    '\\sup': '<mi>sup</mi>',
    '\\inf': '<mi>inf</mi>',
    '\\max': '<mi>max</mi>',
    '\\min': '<mi>min</mi>',
    '\\sin': '<mi>sin</mi>',
    '\\cos': '<mi>cos</mi>',
    '\\tan': '<mi>tan</mi>',
    '\\cot': '<mi>cot</mi>',
    '\\sec': '<mi>sec</mi>',
    '\\csc': '<mi>csc</mi>',
    '\\log': '<mi>log</mi>',
    '\\ln': '<mi>ln</mi>',
    '\\exp': '<mi>exp</mi>',
    '\\sqrt': '<msqrt>',
    '\\frac': '<mfrac>',
    '\\left': '',
    '\\right': '',
    '\\{': '<mo>{</mo>',
    '\\}': '<mo>}</mo>',
    '\\|': '<mo>&#x2225;</mo>',
    '\\langle': '<mo>&#x2329;</mo>',
    '\\rangle': '<mo>&#x232A;</mo>',
    '\\lfloor': '<mo>&#x230A;</mo>',
    '\\rfloor': '<mo>&#x230B;</mo>',
    '\\lceil': '<mo>&#x2308;</mo>',
    '\\rceil': '<mo>&#x2309;</mo>',
    '\\ldots': '<mo>&#x2026;</mo>',
    '\\cdots': '<mo>&#x22EF;</mo>',
    '\\vdots': '<mo>&#x22EE;</mo>',
    '\\ddots': '<mo>&#x22F1;</mo>',
    '\\quad': '<mspace width="1em"/>',
    '\\qquad': '<mspace width="2em"/>',
    '\\,': '<mspace width="0.167em"/>',
    '\\:': '<mspace width="0.222em"/>',
    '\\;': '<mspace width="0.278em"/>',
    '\\!': '<mspace width="-0.167em"/>',
};

function replaceGreekLetters(text) {
    let result = text;
    const keys = Object.keys(LATEX_TO_MATHML).sort((a, b) => b.length - a.length);
    for (const key of keys) {
        if (key.startsWith('\\')) {
            const regex = new RegExp(escapeRegExp(key) + '(?![a-zA-Z])', 'g');
            result = result.replace(regex, LATEX_TO_MATHML[key]);
        }
    }
    return result;
}

function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseFractions(text) {
    let result = text;
    const fractionPattern = /\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g;
    
    while (fractionPattern.test(result)) {
        result = result.replace(fractionPattern, (match, num, den) => {
            return `<mfrac><mrow>${num}</mrow><mrow>${den}</mrow></mfrac>`;
        });
    }
    return result;
}

function parseSquareRoots(text) {
    let result = text;
    const sqrtPattern = /\\sqrt\s*\{([^{}]+)\}/g;
    
    while (sqrtPattern.test(result)) {
        result = result.replace(sqrtPattern, (match, content) => {
            return `<msqrt><mrow>${content}</mrow></msqrt>`;
        });
    }
    return result;
}

function parseSubSuperscripts(text) {
    let result = text;
    
    result = result.replace(/(\w+)\^(\w+)/g, '<msup><mi>$1</mi><mn>$2</mn></msup>');
    result = result.replace(/(\w+)_(\w+)/g, '<msub><mi>$1</mi><mn>$2</mn></msub>');
    
    result = result.replace(/\^\{([^{}]+)\}/g, '<msup><mrow></mrow><mrow>$1</mrow></msup>');
    result = result.replace(/_\{([^{}]+)\}/g, '<msub><mrow></mrow><mrow>$1</mrow></msub>');
    
    return result;
}

function parseParentheses(text) {
    let result = text;
    result = result.replace(/\\left\(/g, '<mo>(</mo>');
    result = result.replace(/\\right\)/g, '<mo>)</mo>');
    result = result.replace(/\\left\[/g, '<mo>[</mo>');
    result = result.replace(/\\right\]/g, '<mo>]</mo>');
    result = result.replace(/\\left\\{/g, '<mo>{</mo>');
    result = result.replace(/\\right\\}/g, '<mo>}</mo>');
    result = result.replace(/\\left\|/g, '<mo>|</mo>');
    result = result.replace(/\\right\|/g, '<mo>|</mo>');
    return result;
}

function wrapInMathML(content, isBlock = false) {
    const display = isBlock ? ' display="block"' : '';
    return `<?xml version="1.0"?>
<math xmlns="http://www.w3.org/1998/Math/MathML"${display}>
  <mrow>
    ${content}
  </mrow>
</math>`;
}

function convertSimpleLaTeXToMathML(latex, isBlock = false) {
    let content = latex.trim();
    
    content = parseParentheses(content);
    content = parseFractions(content);
    content = parseSquareRoots(content);
    content = replaceGreekLetters(content);
    content = parseSubSuperscripts(content);
    
    content = content
        .replace(/([a-zA-Z]+)/g, '<mi>$1</mi>')
        .replace(/(\d+)/g, '<mn>$1</mn>')
        .replace(/([+\-=<>])/g, '<mo>$1</mo>');
    
    content = content.replace(/<mi><mi/g, '<mi').replace(/<\/mi><\/mi>/g, '</mi>');
    
    return wrapInMathML(content, isBlock);
}

function createWordCompatibleMathML(latex, isBlock = false) {
    try {
        const mathml = convertSimpleLaTeXToMathML(latex, isBlock);
        
        const htmlWrapper = `
<html xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">
<body>
${mathml}
</body>
</html>`;

        return {
            mathml: mathml,
            html: htmlWrapper,
            latex: latex
        };
    } catch (error) {
        console.error('LaTeX转换失败:', error);
        return {
            mathml: wrapInMathML(escapeXml(latex), isBlock),
            html: `<html><body><p>${escapeXml(latex)}</p></body></html>`,
            latex: latex
        };
    }
}

function escapeXml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'convertLatexToMathML') {
        try {
            const result = createWordCompatibleMathML(request.latex, false);
            sendResponse({
                success: true,
                mathml: result.mathml,
                html: result.html,
                latex: result.latex
            });
        } catch (error) {
            sendResponse({
                success: false,
                error: error.message
            });
        }
    }
    return true;
});

function createContextMenu() {
    chrome.contextMenus.removeAll(() => {
        chrome.contextMenus.create({
            id: 'ai-formula-exporter-parent',
            title: 'AI公式导出助手',
            contexts: ['selection']
        });

        chrome.contextMenus.create({
            id: 'ai-formula-exporter-download-word',
            title: '下载Word文档',
            parentId: 'ai-formula-exporter-parent',
            contexts: ['selection']
        });

        chrome.contextMenus.create({
            id: 'ai-formula-exporter-copy-latex',
            title: '复制LaTeX代码',
            parentId: 'ai-formula-exporter-parent',
            contexts: ['selection']
        });

        chrome.contextMenus.create({
            id: 'ai-formula-exporter-show-toolbar',
            title: '显示公式工具栏',
            parentId: 'ai-formula-exporter-parent',
            contexts: ['selection']
        });
    });
}

chrome.runtime.onInstalled.addListener(() => {
    createContextMenu();
    console.log('AI公式导出助手右键菜单已创建');
});

chrome.runtime.onStartup.addListener(() => {
    createContextMenu();
    console.log('AI公式导出助手右键菜单已重新创建');
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (!tab || !tab.id) return;

    const menuId = info.menuItemId;
    const selectedText = info.selectionText || '';

    if (selectedText.trim() === '') {
        console.log('没有选中文本');
        return;
    }

    console.log('右键菜单点击:', menuId, '选中的文本:', selectedText.substring(0, 100));

    switch (menuId) {
        case 'ai-formula-exporter-show-toolbar':
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: (text) => {
                    window.dispatchEvent(new CustomEvent('showFormulaToolbar', {
                        detail: { text: text }
                    }));
                },
                args: [selectedText]
            });
            break;

        case 'ai-formula-exporter-download-word':
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: (text) => {
                    window.dispatchEvent(new CustomEvent('copyFormulaAsWord', {
                        detail: { text: text }
                    }));
                },
                args: [selectedText]
            });
            break;

        case 'ai-formula-exporter-copy-latex':
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: (text) => {
                    window.dispatchEvent(new CustomEvent('copyFormulaAsLatex', {
                        detail: { text: text }
                    }));
                },
                args: [selectedText]
            });
            break;
    }
});

console.log('AI公式导出助手后台脚本已加载');
