// ==UserScript==
// @name         表情包管理器
// @namespace    http://tampermonkey.net/
// @version      19.0
// @description  表情包管理器
// @author       bitloom
// @match        https://www.douyin.com/*
// @icon         https://www.google.com/s2/favicons?domain=douyin.com
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // ============================================================
    // --- 模块 1: Config ---
    // ============================================================
    const Config = {
        ids: {
            panel: 'apple-sticker-panel-pure',
            status: 'status-bar',
            list: 'sticker-list'
        },
        text: {
            title: 'Stickers',
            statusReady: 'Ready',
            statusProcessing: 'Processing...',
            statusSuccess: 'Copied!',
            statusError: 'Failed',
            btnClear: 'Clear'
        },
        backend: {
            url: 'http://localhost:5000/upload'
        },
        styles: {
            panel: `
                position: fixed; bottom: 30px; right: 30px; width: 380px; max-height: 80vh;
                background: rgba(255, 255, 255, 0.85);
                backdrop-filter: blur(20px);
                -webkit-backdrop-filter: blur(20px);
                border: 1px solid rgba(0,0,0,0.1);
                box-shadow: 0 20px 40px rgba(0,0,0,0.15);
                z-index: 2147483647;
                display: flex; flex-direction: column;
                font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif;
                user-select: none;
                border-radius: 24px;
                overflow: hidden;
            `,
            header: `
                padding: 24px 24px 10px 24px;
                display: flex; justify-content: space-between; align-items: center;
                cursor: move;
            `,
            title: `
                font-size: 22px; font-weight: 600; color: #1d1d1f; margin: 0; letter-spacing: -0.5px;
            `,
            btnClear: `
                background: rgba(0,0,0,0.05); border: none; color: #0071e3;
                cursor: pointer; padding: 6px 12px; font-size: 13px; font-weight: 500;
                border-radius: 16px; transition: 0.2s;
            `,
            btnClose: `
                background: rgba(0,0,0,0.05); border: none; color: #86868b;
                cursor: pointer; width: 28px; height: 28px; font-size: 20px; line-height: 20px;
                border-radius: 50%; display: flex; align-items: center; justify-content: center;
                transition: 0.2s;
            `,
            status: `
                padding: 0 24px 12px 24px; font-size: 12px; color: #86868b; font-weight: 400;
            `,
            list: `
                padding: 10px 24px 24px 24px; overflow-y: auto;
                display: grid; grid-template-columns: repeat(3, 1fr);
                gap: 12px; align-content: start;
                scrollbar-width: none;
                -webkit-scrollbar-display: none;
            `,
            card: `
                position: relative; width: 100%; padding-bottom: 100%;
                background: #f5f5f7; border-radius: 20px; overflow: hidden;
                cursor: pointer; transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
                border: 1px solid rgba(0,0,0,0.02);
            `,
            cardHover: `
                transform: scale(1.05) translateY(-2px);
                box-shadow: 0 10px 30px rgba(0,0,0,0.12);
                background: #fff;
            `
        }
    };

    // ============================================================
    // --- 模块 2: Network Service ---
    // ============================================================
    class NetworkService {
        constructor(onDataCallback) {
            this.onData = onDataCallback;
            this.currentKeyword = 'unknown';
            this.initInterceptors();
        }

        initInterceptors() {
            const self = this;
            const originalFetch = window.fetch;
            window.fetch = function() {
                return originalFetch.apply(this, arguments).then(function(response) {
                    const args = arguments;
                    if (args[0] && typeof args[0] === 'string' && args[0].includes('/web/im/resource/emoticon/search/')) {
                        try {
                            const urlObj = new URL(args[0]);
                            const kw = urlObj.searchParams.get('keyword');
                            if (kw) self.currentKeyword = decodeURIComponent(kw);
                        } catch(e) {}
                        const clone = response.clone();
                        clone.json().then(function(json) {
                            if (json && json.emoticon_data && json.emoticon_data.sticker_list) {
                                self.onData(json.emoticon_data.sticker_list);
                            }
                        }).catch(function(e){});
                    }
                    return response;
                });
            };

            const originalOpen = XMLHttpRequest.prototype.open;
            const originalSend = XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.open = function(method, url) { this._url = url; return originalOpen.apply(this, arguments); };
            XMLHttpRequest.prototype.send = function() {
                this.addEventListener('load', function() {
                    if (this._url && this._url.includes('/web/im/resource/emoticon/search/')) {
                        try {
                            const urlObj = new URL(this._url);
                            const kw = urlObj.searchParams.get('keyword');
                            if (kw) self.currentKeyword = decodeURIComponent(kw);
                            const json = JSON.parse(this.responseText);
                            if (json && json.emoticon_data && json.emoticon_data.sticker_list) {
                                self.onData(json.emoticon_data.sticker_list);
                            }
                        } catch(e) {}
                    }
                });
                return originalSend.apply(this, arguments);
            };
        }

        fetchBlob(url, onSuccess, onError) {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                anonymous: false,
                headers: { "Referer": "https://www.douyin.com/" },
                responseType: "blob",
                onload: function(response) {
                    if (response.status === 200) onSuccess(response.response);
                    else onError(response.status);
                },
                onerror: function(err) { onError('Network Error'); }
            });
        }

        uploadAndConvert(blob, isAnimated, onSuccess, onError) {
            const formData = new FormData();
            formData.append('file', blob);
            formData.append('keyword', this.currentKeyword);
            formData.append('is_static', !isAnimated);

            GM_xmlhttpRequest({
                method: "POST",
                url: Config.backend.url,
                data: formData,
                responseType: "json",
                onload: function(response) {
                    if (response.status === 200) {
                        try {
                            const res = JSON.parse(response.responseText);
                            if (res.status === 'success') {
                                console.log('Backend Clipboard:', res.clipboard);
                                onSuccess();
                            } else {
                                onError(res.error);
                            }
                        } catch (e) {
                            console.warn('Backend response is not JSON (maybe stream?):', e);
                            onSuccess();
                        }
                    } else {
                        onError('Server Error');
                    }
                },
                onerror: function(err) { onError('Connection Error'); }
            });
        }
    }

    // ============================================================
    // --- 模块 3: UI Service ---
    // ============================================================
    class UIService {
        constructor(onCardClick, onClear, onClose) {
            this.container = null;
            this.listEl = null;
            this.statusEl = null;
            this.onCardClick = onCardClick;
            this.onClear = onClear;
            this.onClose = onClose;
            this.init();
        }

        init() {
            if (document.getElementById(Config.ids.panel)) return;
            this.createPanel();
            this.makeDraggable();
        }

        createPanel() {
            this.container = document.createElement('div');
            this.container.id = Config.ids.panel;
            this.container.style.cssText = Config.styles.panel;

            const header = document.createElement('div');
            header.style.cssText = Config.styles.header;

            const title = document.createElement('h2');
            title.innerText = Config.text.title;
            title.style.cssText = Config.styles.title;

            const btnGroup = document.createElement('div');
            btnGroup.style.display = 'flex';
            btnGroup.style.gap = '8px';

            const clearBtn = document.createElement('button');
            clearBtn.innerText = Config.text.btnClear;
            clearBtn.style.cssText = Config.styles.btnClear;
            clearBtn.onmouseover = () => clearBtn.style.background = 'rgba(0,0,0,0.1)';
            clearBtn.onmouseout = () => clearBtn.style.background = 'rgba(0,0,0,0.05)';
            clearBtn.onclick = this.onClear;

            const closeBtn = document.createElement('button');
            closeBtn.innerHTML = '&times;';
            closeBtn.style.cssText = Config.styles.btnClose;
            closeBtn.onmouseover = () => { closeBtn.style.background = '#e8e8ed'; closeBtn.style.color = '#000'; };
            closeBtn.onmouseout = () => { closeBtn.style.background = 'rgba(0,0,0,0.05)'; closeBtn.style.color = '#86868b'; };
            closeBtn.onclick = this.onClose;

            btnGroup.appendChild(clearBtn);
            btnGroup.appendChild(closeBtn);
            header.appendChild(title);
            header.appendChild(btnGroup);
            this.container.appendChild(header);

            this.statusEl = document.createElement('div');
            this.statusEl.id = Config.ids.status;
            this.statusEl.innerText = Config.text.statusReady;
            this.statusEl.style.cssText = Config.styles.status;
            this.container.appendChild(this.statusEl);

            this.listEl = document.createElement('div');
            this.listEl.id = Config.ids.list;
            this.listEl.style.cssText = Config.styles.list;
            this.container.appendChild(this.listEl);

            document.body.appendChild(this.container);
        }

        makeDraggable() {
            const header = this.container.firstElementChild;
            let isDragging = false;
            let dragOffsetX = 0;
            let dragOffsetY = 0;

            header.onmousedown = (e) => {
                isDragging = true;
                const rect = this.container.getBoundingClientRect();
                dragOffsetX = e.clientX - rect.left;
                dragOffsetY = e.clientY - rect.top;
                this.container.style.right = 'auto';
                this.container.style.bottom = 'auto';
                this.container.style.left = rect.left + 'px';
                this.container.style.top = rect.top + 'px';
            };

            document.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                e.preventDefault();
                this.container.style.left = (e.clientX - dragOffsetX) + 'px';
                this.container.style.top = (e.clientY - dragOffsetY) + 'px';
            });

            document.addEventListener('mouseup', () => { isDragging = false; });
        }

        renderCards(list) {
            if (this.container.style.display === 'none') this.container.style.display = 'flex';
            for (let i = list.length -1; i >= 0; i--) this.renderSingleCard(list[i]);
        }

        renderSingleCard(item) {
            const urlList = item.origin ? item.origin.url_list : (item.thumbnail ? item.thumbnail.url_list : []);
            if (!urlList || urlList.length === 0) return;
            const rawUrl = urlList[0];
            const isAnimated = rawUrl.indexOf('.awebp') !== -1;

            const card = document.createElement('div');
            card.style.cssText = Config.styles.card;

            card.onmouseenter = () => {
                card.style.transform = Config.styles.cardHover.transform;
                card.style.boxShadow = Config.styles.cardHover.boxShadow;
                card.style.background = Config.styles.cardHover.background;
                infoDiv.style.opacity = '1';
            };
            card.onmouseleave = () => {
                card.style.transform = 'scale(1) translateY(0)';
                card.style.boxShadow = 'none';
                card.style.background = '#f5f5f7';
                infoDiv.style.opacity = '0';
            };

            const imgContainer = document.createElement('div');
            imgContainer.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%;';
            const img = document.createElement('img');
            img.src = rawUrl;
            img.style.cssText = 'width: 100%; height: 100%; object-fit: cover;';
            imgContainer.appendChild(img);
            card.appendChild(imgContainer);

            const infoDiv = document.createElement('div');
            infoDiv.style.cssText = 'position: absolute; bottom: 0; left: 0; width: 100%; padding: 4px; background: linear-gradient(to top, rgba(0,0,0,0.4), transparent); opacity: 0; transition: opacity 0.3s;';
            const infoText = document.createElement('span');
            const authorName = item.author ? item.author.name.substring(0, 5) : 'Sticker';
            infoText.innerText = authorName;
            infoText.style.cssText = 'display: block; font-size: 10px; color: #fff; text-align: center; text-shadow: 0 1px 2px rgba(0,0,0,0.5); font-weight: 500;';
            infoDiv.appendChild(infoText);
            card.appendChild(infoDiv);

            if (isAnimated) {
                const dot = document.createElement('div');
                dot.style.cssText = 'position: absolute; top: 6px; right: 6px; width: 6px; height: 6px; background: #0071e3; border-radius: 50%; z-index: 2; box-shadow: 0 0 4px rgba(0,113,227,0.5);';
                card.appendChild(dot);
            }

            card.onclick = () => this.onCardClick(item.id, rawUrl, isAnimated);
            this.listEl.insertBefore(card, this.listEl.firstChild);
        }

        clearList() { if (this.listEl) this.listEl.innerHTML = ''; }
        setStatus(text, color = '#86868b') { if (this.statusEl) { this.statusEl.innerText = text; this.statusEl.style.color = color; } }
        togglePanel(show) { if (this.container) this.container.style.display = show ? 'flex' : 'none'; }
    }

    // ============================================================
    // --- 模块 4: App Controller ---
    // ============================================================
    class StickerApp {
        constructor() {
            this.ui = new UIService(
                this.handleCardClick.bind(this),
                this.handleClear.bind(this),
                () => this.ui.togglePanel(false)
            );
            this.network = new NetworkService(this.handleDataReceived.bind(this));
            this.ui.togglePanel(true);
        }

        handleDataReceived(list) {
            const currentCount = this.ui.listEl.childElementCount;
            this.ui.setStatus((currentCount + list.length) + ' items');
            this.ui.renderCards(list);
        }

        handleCardClick(id, url, isAnimated) {
            const originalText = this.ui.statusEl.innerText;
            this.ui.setStatus('Processing...', '#1d1d1f');

            this.network.fetchBlob(
                url,
                (webpBlob) => {
                    this.network.uploadAndConvert(
                        webpBlob,
                        isAnimated,
                        () => {
                            this.ui.setStatus(Config.text.statusSuccess, '#34c759');
                            setTimeout(() => { this.ui.setStatus(originalText); }, 2000);
                        },
                        (err) => {
                            this.ui.setStatus('Failed: ' + err, '#ff3b30');
                        }
                    );
                },
                (err) => {
                    this.ui.setStatus('Download Failed: ' + err, '#ff3b30');
                }
            );
        }

        handleClear() {
            this.ui.clearList();
            this.ui.setStatus('Cleared');
        }
    }

    setTimeout(() => new StickerApp(), 500);
})();