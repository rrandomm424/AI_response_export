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
            await copyAsMathML();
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
                    <button class="btn btn-copy-mathml" id="btn-copy-mathml" disabled>复制为Word格式</button>
                    <button class="btn btn-copy-latex" id="btn-copy-latex" disabled>复制LaTeX</button>
                </div>
            </div>
            <div class="toolbar-status" id="toolbar-status"></div>
        `;
        document.body.appendChild(floatingToolbar);

        document.getElementById('btn-identify').addEventListener('click', identifySelectedFormula);
        document.getElementById('btn-copy-mathml').addEventListener('click', copyAsMathML);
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
        const btnCopyMathML = document.getElementById('btn-copy-mathml');
        const btnCopyLaTeX = document.getElementById('btn-copy-latex');

        preview.innerHTML = '<span class="placeholder">选中公式后点击"识别公式"</span>';
        status.textContent = '';
        status.className = 'toolbar-status';
        btnCopyMathML.disabled = true;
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
        document.getElementById('btn-copy-mathml').disabled = false;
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
