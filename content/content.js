(function() {
    'use strict';

    let currentSelection = null;
    let formulaData = null;
    let floatingToolbar = null;

    const latexPatterns = [
        /\$\$([\s\S]*?)\$\$/g,
        /\$([^$\n]+?)\$/g,
        /\\\[([\s\S]*?)\\\]/g,
        /\\\(([\s\S]*?)\\\)/g
    ];

    function init() {
        createFloatingToolbar();
        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('showFormulaToolbar', handleShowToolbar);
        window.addEventListener('copyFormulaAsWord', handleCopyAsWord);
        window.addEventListener('copyFormulaAsLatex', handleCopyAsLatex);
    }

    function handleShowToolbar(event) {
        const text = event.detail?.text || '';
        if (!text.trim()) return;

        currentSelection = {
            text: text,
            range: null
        };

        const selection = window.getSelection();
        let rect;
        
        if (selection.rangeCount > 0 && !selection.isCollapsed) {
            rect = selection.getRangeAt(0).getBoundingClientRect();
        } else {
            rect = {
                left: window.innerWidth / 2 - 200,
                top: window.innerHeight / 2 - 150,
                width: 400,
                height: 100,
                bottom: window.innerHeight / 2 - 50
            };
        }

        showToolbar(rect);
        identifySelectedFormula();
    }

    async function handleCopyAsWord(event) {
        const text = event.detail?.text || '';
        if (!text.trim()) {
            showPageNotification('没有选中的文本', 'error');
            return;
        }

        currentSelection = {
            text: text,
            range: null
        };

        identifySelectedFormula();
        
        if (formulaData) {
            await downloadAsWordDocument();
        } else {
            showPageNotification('未识别到公式', 'error');
        }
    }

    async function handleCopyAsLatex(event) {
        const text = event.detail?.text || '';
        if (!text.trim()) {
            showPageNotification('没有选中的文本', 'error');
            return;
        }

        currentSelection = {
            text: text,
            range: null
        };

        identifySelectedFormula();
        
        if (formulaData) {
            await copyAsLaTeX();
        } else {
            showPageNotification('未识别到公式', 'error');
        }
    }

    function showPageNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `ai-formula-notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 24px;
            border-radius: 8px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            z-index: 999999;
            animation: slideIn 0.3s ease-out;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        `;

        if (type === 'success') {
            notification.style.background = '#10b981';
            notification.style.color = 'white';
        } else if (type === 'error') {
            notification.style.background = '#ef4444';
            notification.style.color = 'white';
        } else if (type === 'warning') {
            notification.style.background = '#f59e0b';
            notification.style.color = 'white';
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 2500);
    }

    function createFloatingToolbar() {
        floatingToolbar = document.createElement('div');
        floatingToolbar.id = 'ai-formula-exporter-toolbar';
        floatingToolbar.innerHTML = `
            <div class="toolbar-header">
                <span class="toolbar-title">公式导出</span>
                <button class="toolbar-close" title="关闭">×</button>
            </div>
            <div class="toolbar-content">
                <div class="formula-preview" id="formula-preview">
                    <span class="placeholder">选中公式后点击"识别公式"</span>
                </div>
                <div class="toolbar-actions">
                    <button class="btn btn-identify" id="btn-identify">识别公式</button>
                    <button class="btn btn-download-word" id="btn-download-word" disabled>下载Word文档</button>
                    <button class="btn btn-copy-latex" id="btn-copy-latex" disabled>复制LaTeX</button>
                </div>
            </div>
            <div class="toolbar-status" id="toolbar-status"></div>
        `;
        document.body.appendChild(floatingToolbar);

        document.getElementById('btn-identify').addEventListener('click', identifySelectedFormula);
        document.getElementById('btn-download-word').addEventListener('click', downloadAsWordDocument);
        document.getElementById('btn-copy-latex').addEventListener('click', copyAsLaTeX);
        document.querySelector('.toolbar-close').addEventListener('click', hideToolbar);
    }

    function handleMouseUp(e) {
        const selection = window.getSelection();
        if (selection.rangeCount > 0 && !selection.isCollapsed) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            const selectedText = selection.toString().trim();

            if (selectedText.length > 0) {
                currentSelection = {
                    text: selectedText,
                    range: range.cloneRange()
                };
                showToolbar(rect);
            }
        }
    }

    function handleMouseDown(e) {
        if (floatingToolbar && !floatingToolbar.contains(e.target)) {
            const selection = window.getSelection();
            if (selection.isCollapsed) {
                hideToolbar();
            }
        }
    }

    function showToolbar(rect) {
        if (!floatingToolbar) return;

        floatingToolbar.style.display = 'block';
        
        const toolbarRect = floatingToolbar.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        let left = rect.left + (rect.width / 2) - (toolbarRect.width / 2);
        let top = rect.bottom + 10;

        if (left < 10) left = 10;
        if (left + toolbarRect.width > viewportWidth - 10) {
            left = viewportWidth - toolbarRect.width - 10;
        }

        if (top + toolbarRect.height > viewportHeight - 10) {
            top = rect.top - toolbarRect.height - 10;
        }

        floatingToolbar.style.left = left + 'px';
        floatingToolbar.style.top = (top + window.scrollY) + 'px';

        resetToolbarState();
    }

    function hideToolbar() {
        if (floatingToolbar) {
            floatingToolbar.style.display = 'none';
        }
        currentSelection = null;
        formulaData = null;
    }

    function resetToolbarState() {
        const preview = document.getElementById('formula-preview');
        const status = document.getElementById('toolbar-status');
        const btnDownloadWord = document.getElementById('btn-download-word');
        const btnCopyLaTeX = document.getElementById('btn-copy-latex');

        preview.innerHTML = '<span class="placeholder">选中公式后点击"识别公式"</span>';
        status.textContent = '';
        status.className = 'toolbar-status';
        btnDownloadWord.disabled = true;
        btnCopyLaTeX.disabled = true;
        formulaData = null;
    }

    function identifySelectedFormula() {
        if (!currentSelection || !currentSelection.text) {
            showStatus('请先选中包含公式的文本', 'error');
            return;
        }

        const text = currentSelection.text;
        const latexFormulas = extractLaTeXFormulas(text);

        if (latexFormulas.length > 0) {
            formulaData = {
                type: 'latex',
                original: text,
                formulas: latexFormulas,
                latex: latexFormulas.map(f => f.latex).join('\n\n')
            };
            showFormulasInPreview(latexFormulas);
            enableCopyButtons();
            showStatus('识别到 ' + latexFormulas.length + ' 个公式', 'success');
        } else if (isMathML(text)) {
            formulaData = {
                type: 'mathml',
                original: text,
                mathml: text
            };
            showMathMLPreview(text);
            enableCopyButtons();
            showStatus('识别到MathML公式', 'success');
        } else {
            formulaData = {
                type: 'text',
                original: text,
                latex: text
            };
            showTextPreview(text);
            enableCopyButtons();
            showStatus('将选中内容作为公式处理', 'warning');
        }
    }

    function extractLaTeXFormulas(text) {
        const formulas = [];
        const seen = new Set();

        for (const pattern of latexPatterns) {
            const regex = new RegExp(pattern.source, 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const latex = match[1].trim();
                const fullMatch = match[0];
                const key = latex + '_' + pattern.source;
                if (!seen.has(key) && latex.length > 0) {
                    seen.add(key);
                    formulas.push({
                        latex: latex,
                        full: fullMatch,
                        type: getLatexType(pattern)
                    });
                }
            }
        }

        return formulas;
    }

    function getLatexType(pattern) {
        const source = pattern.source;
        if (source.includes('\\$\\$')) return 'block';
        if (source.includes('\\$')) return 'inline';
        if (source.includes('\\\\\\[')) return 'block';
        if (source.includes('\\\\\\(')) return 'inline';
        return 'inline';
    }

    function isMathML(text) {
        return text.includes('<math') && text.includes('</math>');
    }

    function showFormulasInPreview(formulas) {
        const preview = document.getElementById('formula-preview');
        preview.innerHTML = '';

        formulas.forEach((formula, index) => {
            const div = document.createElement('div');
            div.className = 'formula-item';
            div.innerHTML = `
                <div class="formula-index">${index + 1}</div>
                <div class="formula-latex">${escapeHtml(formula.latex)}</div>
                <div class="formula-type">${formula.type === 'block' ? '块级' : '行内'}</div>
            `;
            preview.appendChild(div);
        });
    }

    function showMathMLPreview(mathml) {
        const preview = document.getElementById('formula-preview');
        preview.innerHTML = `<div class="formula-mathml">${escapeHtml(mathml.substring(0, 200))}${mathml.length > 200 ? '...' : ''}</div>`;
    }

    function showTextPreview(text) {
        const preview = document.getElementById('formula-preview');
        preview.innerHTML = `<div class="formula-text">${escapeHtml(text.substring(0, 300))}${text.length > 300 ? '...' : ''}</div>`;
    }

    function enableCopyButtons() {
        document.getElementById('btn-download-word').disabled = false;
        document.getElementById('btn-copy-latex').disabled = false;
    }

    function showStatus(message, type) {
        const status = document.getElementById('toolbar-status');
        status.textContent = message;
        status.className = 'toolbar-status status-' + type;
        setTimeout(() => {
            if (status.textContent === message) {
                status.textContent = '';
            }
        }, 3000);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async function downloadAsWordDocument() {
        if (!formulaData) {
            showStatus('没有可下载的公式', 'error');
            return;
        }

        try {
            showStatus('正在生成Word文档...', 'warning');
            
            let formulasHtml = '';
            let latexFormulas = [];

            if (formulaData.type === 'latex' && formulaData.formulas) {
                for (const formula of formulaData.formulas) {
                    const mathml = await convertLaTeXToMathML(formula.latex);
                    latexFormulas.push(formula.latex);
                    formulasHtml += `
                        <div style="margin: 15px 0; padding: 10px; background: #f8f9fa; border-radius: 4px;">
                            <div style="font-size: 12px; color: #666; margin-bottom: 8px;">公式 ${latexFormulas.length}</div>
                            ${mathml}
                            <div style="font-size: 11px; color: #999; margin-top: 8px; font-family: monospace;">
                                LaTeX: ${escapeHtml(formula.latex)}
                            </div>
                        </div>
                    `;
                }
            } else if (formulaData.type === 'mathml') {
                formulasHtml += `
                    <div style="margin: 15px 0; padding: 10px; background: #f8f9fa; border-radius: 4px;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 8px;">公式 1</div>
                        ${formulaData.mathml}
                    </div>
                `;
            } else {
                const mathml = await convertLaTeXToMathML(formulaData.latex);
                formulasHtml += `
                    <div style="margin: 15px 0; padding: 10px; background: #f8f9fa; border-radius: 4px;">
                        <div style="font-size: 12px; color: #666; margin-bottom: 8px;">公式 1</div>
                        ${mathml}
                    </div>
                `;
            }

            const htmlContent = generateWordCompatibleHtml(formulasHtml, latexFormulas);
            downloadFile(htmlContent, '公式导出_' + getTimestamp() + '.doc', 'application/msword');
            
            showStatus('Word文档已下载', 'success');
            showPageNotification('公式文档已下载成功！', 'success');
        } catch (error) {
            console.error('生成文档失败:', error);
            showStatus('生成文档失败: ' + error.message, 'error');
            showPageNotification('生成文档失败: ' + error.message, 'error');
        }
    }

    function generateWordCompatibleHtml(formulasHtml, latexFormulas) {
        const timestamp = new Date().toLocaleString('zh-CN');
        
        return `
<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
    <title>AI公式导出</title>
    <!--[if gte mso 9]>
    <xml>
        <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
    </xml>
    <![endif]-->
    <style>
        body {
            font-family: 'Microsoft YaHei', 'SimHei', Arial, sans-serif;
            font-size: 12pt;
            line-height: 1.6;
            padding: 20px;
            margin: 0;
        }
        h1 {
            font-size: 18pt;
            color: #333;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
            margin-bottom: 20px;
        }
        .info-box {
            background: #f3f4f6;
            padding: 12px 16px;
            border-left: 4px solid #667eea;
            margin-bottom: 20px;
            font-size: 10pt;
            color: #666;
        }
        .formula-section {
            margin-bottom: 20px;
        }
        .formula-title {
            font-size: 12pt;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }
        .latex-code {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            padding: 10px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 10pt;
            margin-top: 10px;
            white-space: pre-wrap;
            word-break: break-all;
        }
        @page {
            size: A4;
            margin: 1in;
        }
    </style>
</head>
<body>
    <h1>AI公式导出</h1>
    
    <div class="info-box">
        <strong>导出时间：</strong>${timestamp}<br>
        <strong>公式数量：</strong>${latexFormulas.length || 1} 个<br>
        <strong>来源：</strong>AI公式导出助手浏览器插件
    </div>

    <div class="formula-section">
        <div class="formula-title">识别到的公式：</div>
        ${formulasHtml}
    </div>

    ${latexFormulas.length > 0 ? `
    <div class="formula-section">
        <div class="formula-title">LaTeX 源代码：</div>
        ${latexFormulas.map((latex, index) => `
            <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; margin-bottom: 5px;">公式 ${index + 1}:</div>
                <div class="latex-code">${escapeHtml(latex)}</div>
            </div>
        `).join('')}
    </div>
    ` : ''}

</body>
</html>`;
    }

    function downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
    }

    function getTimestamp() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');
        const second = String(now.getSeconds()).padStart(2, '0');
        return `${year}${month}${day}_${hour}${minute}${second}`;
    }

    async function copyAsMathML() {
        if (!formulaData) {
            showStatus('没有可复制的公式', 'error');
            return;
        }

        try {
            let mathml;
            if (formulaData.type === 'mathml') {
                mathml = formulaData.original;
            } else {
                mathml = await convertLaTeXToMathML(formulaData.latex);
            }

            await copyToClipboardWithMathML(mathml, formulaData.latex || formulaData.original);
            showStatus('已复制为Word兼容格式', 'success');
        } catch (error) {
            console.error('复制失败:', error);
            showStatus('复制失败: ' + error.message, 'error');
        }
    }

    async function copyAsLaTeX() {
        if (!formulaData) {
            showStatus('没有可复制的公式', 'error');
            return;
        }

        try {
            const text = formulaData.latex || formulaData.original;
            await navigator.clipboard.writeText(text);
            showStatus('已复制LaTeX代码', 'success');
        } catch (error) {
            console.error('复制失败:', error);
            showStatus('复制失败: ' + error.message, 'error');
        }
    }

    async function convertLaTeXToMathML(latex) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                action: 'convertLatexToMathML',
                latex: latex
            }, (response) => {
                if (response && response.success) {
                    resolve(response.mathml);
                } else {
                    reject(new Error(response?.error || '转换失败'));
                }
            });
        });
    }

    async function copyToClipboardWithMathML(mathml, text) {
        const dataTransfer = new DataTransfer();
        
        dataTransfer.setData('text/plain', text);
        dataTransfer.setData('text/html', mathml);
        dataTransfer.setData('application/mathml+xml', mathml);

        try {
            await navigator.clipboard.write([
                new ClipboardItem({
                    'text/plain': new Blob([text], { type: 'text/plain' }),
                    'text/html': new Blob([mathml], { type: 'text/html' }),
                    'application/mathml+xml': new Blob([mathml], { type: 'application/mathml+xml' })
                })
            ]);
        } catch (clipboardError) {
            console.log('Clipboard API 失败，尝试备用方法');
            
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = mathml;
            tempDiv.contentEditable = 'true';
            tempDiv.style.position = 'fixed';
            tempDiv.style.left = '-9999px';
            document.body.appendChild(tempDiv);
            
            const range = document.createRange();
            range.selectNodeContents(tempDiv);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            
            document.execCommand('copy');
            
            selection.removeAllRanges();
            document.body.removeChild(tempDiv);
        }
    }

    init();

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'getSelectedText') {
            const selection = window.getSelection();
            sendResponse({
                text: selection.toString(),
                hasSelection: !selection.isCollapsed
            });
        } else if (request.action === 'identifyAndCopy') {
            identifySelectedFormula();
            setTimeout(() => {
                if (formulaData) {
                    copyAsMathML();
                    sendResponse({ success: true });
                } else {
                    sendResponse({ success: false, error: '未识别到公式' });
                }
            }, 100);
            return true;
        }
    });

})();
