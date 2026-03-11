// --- SMART ASSET PRELOADER (FOR FIRST OPEN) ---
        const ASSETS_CACHE_NAME = 'camcash-v1-assets';
        const ESSENTIAL_ASSETS = [
            'https://cdn.tailwindcss.com',
            'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
            'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/webfonts/fa-solid-900.woff2',
            'https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js',
            'https://www.gstatic.com/firebasejs/8.10.0/firebase-auth.js',
            'https://www.gstatic.com/firebasejs/8.10.0/firebase-database.js',
            'https://www.gstatic.com/firebasejs/8.10.0/firebase-storage.js',
            'cropper.min.js',
            'style.css',
            'script.js'
        ];

        function updateLoadingStatus(text) {
            const sText = document.getElementById('splash-loading-text');
            const aText = document.getElementById('app-loader-text');
            const statusText = text.toUpperCase();
            if(sText) sText.innerText = statusText;
            if(aText) aText.innerText = statusText;
        }

        async function preloadEssentialAssets() {
            if (!('caches' in window)) return;

            const isFirstLoad = !localStorage.getItem('app_assets_downloaded');
            if (!isFirstLoad) {
                // Silently refresh cache in background
                caches.open(ASSETS_CACHE_NAME).then(cache => cache.addAll(ESSENTIAL_ASSETS)).catch(() => {});
                return;
            }

            try {
                updateLoadingStatus("Downloading Resources (First Time)...");
                const cache = await caches.open(ASSETS_CACHE_NAME);
                
                await cache.addAll(ESSENTIAL_ASSETS);
                
                localStorage.setItem('app_assets_downloaded', 'true');
                updateLoadingStatus("Resources Ready! Finalizing...");
            } catch (error) {
                console.warn("Asset pre-download failed, using standard load.", error);
            }
        }

        // --- DICEBEAR AVATAR HELPER ---
        function getAvatarUrl(name, photoURL) {
            if (photoURL && photoURL !== 'undefined') return photoURL;
            return `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name || 'User')}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffdfbf,ffd5dc`;
        }

        function getDistance(lat1, lon1, lat2, lon2) {
            const R = 6371; 
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return (R * c).toFixed(1);
        }

        // --- PULL TO REFRESH LOGIC ---
        let ptrStartY = 0;
        let ptrCurrentY = 0;
        let isPulling = false;

        document.addEventListener('DOMContentLoaded', () => {
            const chatsContainer = document.getElementById('chats');
            const ptrSpinner = document.getElementById('ptr-spinner');
            const ptrIcon = document.getElementById('ptr-icon');

            if(chatsContainer && ptrSpinner) {
                chatsContainer.addEventListener('touchstart', (e) => {
                    if (chatsContainer.scrollTop === 0) {
                        ptrStartY = e.touches[0].clientY;
                        isPulling = true;
                    }
                }, {passive: true});

                chatsContainer.addEventListener('touchmove', (e) => {
                    if (!isPulling) return;
                    ptrCurrentY = e.touches[0].clientY;
                    let dy = ptrCurrentY - ptrStartY;
                    if (dy > 0 && chatsContainer.scrollTop === 0) {
                        let moveY = Math.min(dy * 0.4, 60); 
                        ptrSpinner.style.transform = `translateY(${moveY}px)`;
                    }
                }, {passive: true});

                chatsContainer.addEventListener('touchend', () => {
                    if (!isPulling) return;
                    isPulling = false;
                    let dy = ptrCurrentY - ptrStartY;
                    if (dy > 60 && chatsContainer.scrollTop === 0) {
                        if(ptrIcon) ptrIcon.classList.add('fa-spin');
                        if(typeof renderFriends === 'function') renderFriends();
                        setTimeout(() => {
                            resetPTR();
                        }, 1000);
                    } else {
                        resetPTR();
                    }
                });

                function resetPTR() {
                    ptrSpinner.style.transform = `translateY(-100%)`;
                    if(ptrIcon) ptrIcon.classList.remove('fa-spin');
                }
            }
        });

        // --- GLOBAL OUTSIDE CLICK MENU DISMISSER ---
        document.addEventListener('click', (e) => {
            const voiceMenu = document.getElementById('voice-effect-menu');
            const voiceBtn = e.target.closest('[onclick="toggleVoiceEffectMenu(event)"]');
            if (voiceMenu && !voiceMenu.classList.contains('hidden') && !voiceMenu.contains(e.target) && !voiceBtn) {
                voiceMenu.classList.add('hidden');
            }

            const schedMenu = document.getElementById('schedule-menu');
            const schedBtn = e.target.closest('[onclick="toggleScheduleMenu(event)"]');
            if (schedMenu && !schedMenu.classList.contains('hidden') && !schedMenu.contains(e.target) && !schedBtn) {
                schedMenu.classList.add('hidden');
            }

            const attachMenu = document.getElementById('attachment-menu');
            const attachBtn = e.target.closest('[onclick="toggleAttachmentMenu(event)"]');
            if (attachMenu && attachMenu.style.display === 'flex' && !attachMenu.contains(e.target) && !attachBtn) {
                attachMenu.style.display = 'none';
            }

            const emojiMenu = document.getElementById('emoji-picker');
            const emojiBtn = e.target.closest('#emoji-picker'); 
            if (emojiMenu && !emojiMenu.classList.contains('hidden') && !emojiMenu.contains(e.target)) {
                // Future trigger proof
            }
        });

        window.closeAllChatPopups = function() {
            const attachment = document.getElementById('attachment-menu');
            const voice = document.getElementById('voice-effect-menu');
            const schedule = document.getElementById('schedule-menu');
            const emoji = document.getElementById('emoji-picker');
            if (attachment) attachment.style.display = 'none';
            if (voice) voice.classList.add('hidden');
            if (schedule) schedule.classList.add('hidden');
            if (emoji) emoji.classList.add('hidden');
        };

        window.toggleAttachmentMenu = function(e) {
            if(e) e.stopPropagation();
            const menu = document.getElementById('attachment-menu');
            const isVisible = menu.style.display === 'flex';
            closeAllChatPopups();
            if (!isVisible) {
                menu.style.display = 'flex';
            }
        }

        // --- ONESIGNAL INIT DEFERRED ---
        // Yeh function Median.co automatically call karta hai jab app open hoti hai
        window.median_onesignal_info = function (info) {
            const uid = (typeof myId !== 'undefined' && myId) || localStorage.getItem('camcash_uid');
            if (info && info.oneSignalUserId && uid) {
                localStorage.setItem("player_id", info.oneSignalUserId);
                const checkDb = setInterval(() => {
                    if (typeof db !== 'undefined' && db) {
                        db.ref('users/' + uid).update({ oneSignalPlayerId: info.oneSignalUserId });
                        clearInterval(checkDb);
                    }
                }, 500);
                setTimeout(() => clearInterval(checkDb), 10000);
            }
        };

        function initOneSignal(userId) {
            window.OneSignal = window.OneSignal || [];
            OneSignal.push(function() {
                OneSignal.init({
                    appId: "99497421-b21e-498a-9283-4cb2a377fc90", 
                    notifyButton: { enable: false }, // Keep it clean
                    allowLocalhostAsSecureOrigin: true
                });
                
                // Request push notification permission
                OneSignal.showSlidedownPrompt();
                
                if(userId) {
                    OneSignal.setExternalUserId(userId);
                }

                OneSignal.getUserId(function(playerId) {
                    if (playerId) {
                        console.log("OneSignal Registered:", playerId);
                        localStorage.setItem("player_id", playerId);
                        if (typeof db !== 'undefined' && userId) {
                            db.ref('users/' + userId).update({ oneSignalPlayerId: playerId });
                        }
                    }
                });

                OneSignal.on('subscriptionChange', function (isSubscribed) {
                    if (isSubscribed) {
                        OneSignal.getUserId(function(playerId) {
                            if (playerId) {
                                localStorage.setItem("player_id", playerId);
                                if (typeof db !== 'undefined' && userId) {
                                    db.ref('users/' + userId).update({ oneSignalPlayerId: playerId });
                                }
                            }
                        });
                    }
                });
            });
        }

        // --- NETWORK STATUS MONITORING ---
        let wasOffline = false;
        function updateNetworkStatus() {
            const overlay = document.getElementById('no-internet-screen');
            if (!navigator.onLine) {
                wasOffline = true;
                if(overlay) {
                    overlay.classList.remove('hidden');
                    overlay.classList.add('flex');
                }
                showSystemNotification('Connection Lost', 'You are currently offline.', 'error');
            } else {
                if(wasOffline) {
                    // Refresh from server when internet returns as requested
                    window.location.reload(true);
                    return;
                }
                if(overlay) {
                    overlay.classList.add('hidden');
                    overlay.classList.remove('flex');
                }
            }
        }

        window.checkInternetConnection = function() {
            if (!navigator.onLine) {
                showSystemNotification('Still Offline', 'Please check your connection and try again.', 'error');
            } else {
                updateNetworkStatus();
            }
        };

        window.addEventListener('online', updateNetworkStatus);
        window.addEventListener('offline', updateNetworkStatus);

        // --- FEATURE POPUPS LOGIC ---
        window.showFeaturePopup = function(key, title, desc, icon, colorClass = 'text-blue-500 bg-blue-100') {
            if (localStorage.getItem('feature_seen_' + key)) return;
            
            const modal = document.getElementById('feature-intro-modal');
            const box = document.getElementById('feature-intro-box');
            
            document.getElementById('feature-intro-title').innerText = title;
            document.getElementById('feature-intro-desc').innerText = desc;
            document.getElementById('feature-intro-icon').className = icon;
            document.getElementById('feature-intro-icon-bg').className = `w-20 h-20 rounded-full flex items-center justify-center text-4xl mb-4 shadow-inner ${colorClass}`;
            
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            modal.classList.remove('pointer-events-none');
            
            void modal.offsetWidth;
            
            modal.classList.remove('opacity-0');
            box.classList.remove('scale-95');
            
            localStorage.setItem('feature_seen_' + key, 'true');
        }

        window.checkNewGamesPopup = function() {
            if (localStorage.getItem('new_games_popup_seen')) return;
            const modal = document.getElementById('new-games-popup');
            const box = document.getElementById('new-games-box');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            modal.classList.remove('pointer-events-none');
            void modal.offsetWidth;
            modal.classList.remove('opacity-0');
            box.classList.remove('scale-95');
        };

        window.closeNewGamesPopup = function() {
            const modal = document.getElementById('new-games-popup');
            const box = document.getElementById('new-games-box');
            modal.classList.add('opacity-0');
            modal.classList.add('pointer-events-none');
            box.classList.add('scale-95');
            localStorage.setItem('new_games_popup_seen', 'true');
            setTimeout(() => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }, 300);
        };

        window.closeFeaturePopup = function() {
            const modal = document.getElementById('feature-intro-modal');
            const box = document.getElementById('feature-intro-box');
            modal.classList.add('opacity-0');
            modal.classList.add('pointer-events-none');
            box.classList.add('scale-95');
            setTimeout(() => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }, 300);
        }




        // --- CUSTOM BEAUTIFUL IN-APP MODAL ALERT ---
        window.originalAlert = window.alert;
        window.alert = function(msg) {
            const modal = document.getElementById('custom-alert-modal');
            const msgEl = document.getElementById('custom-alert-msg');
            const box = document.getElementById('custom-alert-box');
            msgEl.innerText = msg;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            void modal.offsetWidth;
            modal.classList.remove('opacity-0');
            box.classList.remove('scale-95');
        };
        window.closeCustomAlert = function() {
            const modal = document.getElementById('custom-alert-modal');
            const box = document.getElementById('custom-alert-box');
            modal.classList.add('opacity-0');
            box.classList.add('scale-95');
            setTimeout(() => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }, 300);
        }

        // --- SCREENSHOT & PRIVACY BLOCKER ---
        const antiScreenOverlay = document.createElement('div');
        antiScreenOverlay.id = "anti-screenshot-overlay";
        antiScreenOverlay.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;background:black;z-index:9999999;display:none;color:white;align-items:center;justify-content:center;flex-direction:column;font-size:18px;font-weight:bold;";
        antiScreenOverlay.innerHTML = "<i class='fas fa-shield-alt text-6xl mb-4 block text-center text-blue-500'></i> <span class='text-2xl font-black'>Privacy Protection</span><span class='text-[10px] text-gray-400 mt-2 font-bold uppercase tracking-widest'>Screenshots & Recording Blocked</span>";
        document.body.appendChild(antiScreenOverlay);

        async function sendScreenshotAlert() {
            if(currentChatId && currentChatId !== 'global' && currentChatId !== 'camcash_official') {
                const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
                try {
                    await db.ref('messages/' + chatId).push({
                        senderId: myId,
                        user: myName,
                        text: `⚠️ ${myName} tried to take a screenshot!`,
                        status: 'sent',
                        timestamp: firebase.database.ServerValue.TIMESTAMP,
                        type: 'system_alert'
                    });
                } catch(e) {}
            }
        }

        document.addEventListener('visibilitychange', () => {
            if(document.visibilityState === 'hidden') {
                antiScreenOverlay.style.display = 'flex';
            } else {
                antiScreenOverlay.style.display = 'none';
            }
        });
        document.addEventListener('keyup', (e) => {
            if (e.key === 'PrintScreen') {
                navigator.clipboard.writeText('');
                alert('Screenshots are disabled for privacy reasons.');
                sendScreenshotAlert();
            }
        });

        // --- SYNTHESIZED SOUND LOGIC ---
        window.playCustomSound = function(type) {
            try {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (!AudioContext) return;
                const ctx = new AudioContext();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                if (type === 'pop') {
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(800, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.1);
                    gain.gain.setValueAtTime(0.3, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.1);
                } else if (type === 'chime') {
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(1200, ctx.currentTime);
                    gain.gain.setValueAtTime(0.2, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                } else if (type === 'blip') {
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(400, ctx.currentTime);
                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.05);
                } else if (type === 'receive') {
                    // Enhanced double chime for receive sound
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(1000, ctx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
                    gain.gain.setValueAtTime(0, ctx.currentTime);
                    gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

                    const osc2 = ctx.createOscillator();
                    const gain2 = ctx.createGain();
                    osc2.type = 'sine';
                    osc2.frequency.setValueAtTime(1500, ctx.currentTime + 0.15);
                    osc2.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.25);
                    gain2.gain.setValueAtTime(0, ctx.currentTime + 0.15);
                    gain2.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.2);
                    gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

                    osc.connect(gain); gain.connect(ctx.destination);
                    osc2.connect(gain2); gain2.connect(ctx.destination);

                    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.2);
                    osc2.start(ctx.currentTime + 0.15); osc2.stop(ctx.currentTime + 0.4);
                }
            } catch(e) {}
        };

        window.playSendSound = function() {
            const snd = state.notifications.send_sound_type || 'pop';
            if(state.notifications.send_sound !== false && snd !== 'off') {
                playCustomSound(snd);
            }
        };

        window.playReceiveSound = function() {
            if(state.notifications.receive_sound !== false) {
                playCustomSound('receive');
            }
        };

        // --- FULL SCREEN EMOJI ANIMATION ---
        window.animatedMsgs = new Set();
        window.triggerFullScreenEmoji = function(emojiType) {
            const container = document.createElement('div');
            container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:999999;overflow:hidden;';
            document.body.appendChild(container);

            const emojiMap = { 'heart': ['❤️','💖','✨','💘'], 'cash': ['💸','💰','🤑','💵'] };
            const emojis = emojiMap[emojiType] || ['✨'];

            for(let i=0; i<30; i++) {
                const el = document.createElement('div');
                el.innerText = emojis[Math.floor(Math.random() * emojis.length)];
                const size = Math.random() * 2 + 1.5; 
                const left = Math.random() * 100;
                const duration = Math.random() * 2 + 2; 
                const delay = Math.random() * 0.5;

                el.style.cssText = `
                    position:absolute;
                    font-size:${size}rem;
                    left:${left}%;
                    bottom:-10%;
                    opacity: 1;
                    transform: translateY(0) rotate(0deg);
                    animation: floatUpEmoji ${duration}s ease-in ${delay}s forwards;
                    filter: drop-shadow(0 4px 6px rgba(0,0,0,0.2));
                `;
                container.appendChild(el);
            }
            setTimeout(() => container.remove(), 5000);
        }

        window.showBigMagicEmoji = function(emoji) {
            const overlay = document.createElement('div');
            overlay.className = "fixed inset-0 z-[9999999] pointer-events-none flex items-center justify-center bg-black/10 backdrop-blur-[2px] transition-opacity";
            overlay.innerHTML = `<div class="text-[120px] animate-[magicPop_1.2s_ease-out_forwards] drop-shadow-2xl">${emoji}</div>`;
            document.body.appendChild(overlay);
            setTimeout(() => {
                overlay.style.opacity = '0';
                setTimeout(() => overlay.remove(), 300);
            }, 1200);
        };

        // --- GIPHY API INTEGRATION ---
        const GIPHY_API_KEY = "w24f5nnLL5WPtZGuJ2H63YWnziuzQjt8";
        let giphyTimeout = null;

        window.openGiphyModal = function() {
            closeAllChatPopups();
            document.getElementById('giphy-modal').classList.remove('hidden');
            document.getElementById('giphy-modal').classList.add('flex');
            document.getElementById('giphy-search-input').value = '';
            fetchGiphyTrending();
            setTimeout(() => document.getElementById('giphy-search-input').focus(), 300);
        };

        window.closeGiphyModal = function() {
            document.getElementById('giphy-modal').classList.add('hidden');
            document.getElementById('giphy-modal').classList.remove('flex');
        };

        window.debounceGiphySearch = function(query) {
            clearTimeout(giphyTimeout);
            giphyTimeout = setTimeout(() => {
                if(query.trim() === '') fetchGiphyTrending();
                else fetchGiphySearch(query);
            }, 500);
        };

        async function fetchGiphyTrending() {
            const res = document.getElementById('giphy-results');
            res.innerHTML = '<div class="col-span-2 text-center py-10"><i class="fas fa-spinner fa-spin text-pink-500 text-2xl"></i></div>';
            try {
                const req = await fetch(`https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=20&rating=g`);
                const data = await req.json();
                renderGiphyResults(data.data);
            } catch(e) { res.innerHTML = '<div class="col-span-2 text-center text-red-500 font-bold">Failed to load GIFs</div>'; }
        }

        async function fetchGiphySearch(query) {
            const res = document.getElementById('giphy-results');
            res.innerHTML = '<div class="col-span-2 text-center py-10"><i class="fas fa-spinner fa-spin text-pink-500 text-2xl"></i></div>';
            try {
                const req = await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(query)}&limit=20&rating=g`);
                const data = await req.json();
                renderGiphyResults(data.data);
            } catch(e) {
                res.innerHTML = '<div class="col-span-2 text-center py-10 text-red-500 font-bold">Failed to search GIFs</div>';
            }
        }

        function renderGiphyResults(gifs) {
            const res = document.getElementById('giphy-results');
            if(gifs.length === 0) { res.innerHTML = '<div class="col-span-2 text-center text-gray-500 font-bold mt-10">No GIFs found</div>'; return; }
            res.innerHTML = gifs.map(g => `<img src="${g.images.fixed_height.url}" class="w-full h-32 object-cover rounded-xl cursor-pointer hover:opacity-80 active:scale-95 transition shadow-sm border border-gray-200" onclick="sendGiphy('${g.images.downsized.url}')">`).join('');
        }

        // Send GIF Logic Modified for Pre-Preview with Caption
        let pendingGifUrl = '';
        window.sendGiphy = function(url) {
            closeGiphyModal();
            pendingGifUrl = url;
            document.getElementById('gif-preview-img').src = url;
            document.getElementById('gif-caption-input').value = '';
            document.getElementById('gif-preview-modal').classList.remove('hidden');
            document.getElementById('gif-preview-modal').classList.add('flex');
            setTimeout(() => document.getElementById('gif-caption-input').focus(), 100);
        };

        window.closeGifPreview = function() {
            document.getElementById('gif-preview-modal').classList.add('hidden');
            document.getElementById('gif-preview-modal').classList.remove('flex');
            pendingGifUrl = '';
        };

        window.confirmSendGif = async function() {
            const caption = document.getElementById('gif-caption-input').value.trim();
            const url = pendingGifUrl;
            closeGifPreview();
            
            if (state.chatDisabled) return alert("Your chat privileges are disabled.");
            if (!currentChatId || currentChatId === 'camcash_official') return;
            const chatId = currentChatId.startsWith('group_') ? currentChatId : (currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`));
            
            const msgData = { 
                senderId: myId, user: myName, type: 'image', mediaUrl: url, text: caption || 'GIF', 
                status: 'sent', timestamp: firebase.database.ServerValue.TIMESTAMP 
            };
            
            await db.ref('messages/' + chatId).push(msgData);
            if(currentChatId !== 'global' && currentChatId !== myId) window.sendOneSignalPush(currentChatId, "New GIF", `${myName} sent you a GIF!`, 'messages');
            playSendSound();
            scrollToBottom(false);
        };

        // --- VOICE NOTE RECORDING SYSTEM (4 Changers) ---
        let isRecordingVN = false;
        let vnRecorder;
        let vnStream;
        let vnChunks = [];
        let vnBlob = null;
        let selectedVnEffect = 'normal';
        let recTimerInterval;

        window.startVoiceRecord = async function() {
            if(isRecordingVN) return;
            try {
                vnStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                vnRecorder = new MediaRecorder(vnStream);
                vnChunks = [];
                vnRecorder.ondataavailable = e => vnChunks.push(e.data);
                vnRecorder.onstop = () => {
                    vnBlob = new Blob(vnChunks, { type: 'audio/webm' });
                    if(vnChunks.length > 0) openVoicePreview();
                };
                vnRecorder.start();
                isRecordingVN = true;
                
                document.getElementById('recording-ui').classList.remove('hidden');
                document.getElementById('msg-input').classList.add('hidden');
                document.getElementById('btn-plus-attachment').classList.add('opacity-0');
                document.getElementById('btn-magic-voice').classList.add('opacity-0');
                const micBtn = document.getElementById('inline-mic-btn');
                micBtn.classList.add('mic-active-pulse');
                micBtn.classList.remove('from-green-400', 'to-green-600');
                
                let s = 0;
                document.getElementById('recording-timer').innerText = '0:00';
                recTimerInterval = setInterval(() => {
                    s++;
                    const m = Math.floor(s/60);
                    const sec = s%60;
                    document.getElementById('recording-timer').innerText = `${m}:${sec<10?'0':''}${sec}`;
                }, 1000);
            } catch(e) {
                console.warn(e);
                alert("Microphone permission denied.");
            }
        };

        window.stopVoiceRecord = function() {
            if (isRecordingVN && vnRecorder) {
                vnRecorder.stop();
                isRecordingVN = false;
                clearInterval(recTimerInterval);
                if(vnStream) vnStream.getTracks().forEach(t => t.stop());
                
                document.getElementById('recording-ui').classList.add('hidden');
                document.getElementById('msg-input').classList.remove('hidden');
                document.getElementById('btn-plus-attachment').classList.remove('opacity-0');
                document.getElementById('btn-magic-voice').classList.remove('opacity-0');
                const micBtn = document.getElementById('inline-mic-btn');
                micBtn.classList.remove('mic-active-pulse');
                micBtn.classList.add('from-green-400', 'to-green-600');
            }
        };

        window.openVoicePreview = function() {
            if(!vnBlob) return;
            const url = URL.createObjectURL(vnBlob);
            document.getElementById('vn-audio-player').src = url;
            selectedVnEffect = 'normal';
            document.getElementById('voice-preview-modal').classList.remove('hidden');
            document.getElementById('voice-preview-modal').classList.add('flex');
        };

        window.closeVoicePreview = function() {
            document.getElementById('voice-preview-modal').classList.add('hidden');
            document.getElementById('voice-preview-modal').classList.remove('flex');
            document.getElementById('vn-audio-player').pause();
            vnBlob = null;
        };

        window.applyVoiceEffect = function(effect) {
            selectedVnEffect = effect;
            const player = document.getElementById('vn-audio-player');
            if(effect === 'chipmunk') { player.playbackRate = 1.5; player.preservesPitch = false; }
            else if(effect === 'deep') { player.playbackRate = 0.7; player.preservesPitch = false; }
            else if(effect === 'fast') { player.playbackRate = 1.5; player.preservesPitch = true; }
            else { player.playbackRate = 1.0; player.preservesPitch = true; }
            player.play();
        };

        window.sendVoiceNote = async function() {
            if(!vnBlob) return;
            
            const btn = document.getElementById('btn-send-vn');
            const originalBtnHtml = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
            btn.disabled = true;

            try {
                const mediaUrl = await uploadToCloudinary(vnBlob, 'video'); // Cloudinary uses video resource type for audio
                
                closeVoicePreview();
                const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
                
                await db.ref('messages/' + chatId).push({
                    senderId: myId, user: myName, type: 'audio', mediaUrl: mediaUrl, 
                    voiceEffect: selectedVnEffect, status: 'sent', 
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                });
                
                if (currentChatId !== 'global' && currentChatId !== myId) {
                    window.sendOneSignalPush(currentChatId, "New Voice Note 🎤", `${myName} sent you a voice note.`, 'messages');
                }
                
                playSendSound();
                scrollToBottom(false);
            } catch(e) {
                alert("Voice note upload failed: " + e.message);
            } finally {
                btn.innerHTML = originalBtnHtml;
                btn.disabled = false;
            }
        };

        window.applyPlaybackEffect = function(player, effect) {
            if(effect === 'chipmunk') { player.playbackRate = 1.5; player.preservesPitch = false; }
            else if(effect === 'deep') { player.playbackRate = 0.7; player.preservesPitch = false; }
            else if(effect === 'fast') { player.playbackRate = 1.5; player.preservesPitch = true; }
            else { player.playbackRate = 1.0; player.preservesPitch = true; }
        };

        // --- NATIVE POLL SYSTEM INTEGRATION ---
        window.openPollModal = function() {
            document.getElementById('poll-modal').classList.remove('hidden');
            document.getElementById('poll-modal').classList.add('flex');
            document.getElementById('poll-question').value = '';
            document.getElementById('poll-options-container').innerHTML = `
                <input type="text" class="poll-option-input w-full p-3 rounded-xl bg-gray-50 border border-gray-200 focus:border-green-400 outline-none text-sm font-medium transition" placeholder="Option 1">
                <input type="text" class="poll-option-input w-full p-3 rounded-xl bg-gray-50 border border-gray-200 focus:border-green-400 outline-none text-sm font-medium transition" placeholder="Option 2">
            `;
            document.getElementById('poll-multiple-toggle').checked = false;
        };

        window.closePollModal = function() {
            document.getElementById('poll-modal').classList.add('hidden');
            document.getElementById('poll-modal').classList.remove('flex');
        };

        window.addPollOptionUI = function() {
            const container = document.getElementById('poll-options-container');
            const inputs = container.querySelectorAll('.poll-option-input');
            if (inputs.length >= 7) return alert("Maximum 7 options allowed per poll.");
            const input = document.createElement('input');
            input.type = 'text';
            input.className = "poll-option-input w-full p-3 rounded-xl bg-gray-50 border border-gray-200 focus:border-green-400 outline-none text-sm font-medium transition mt-2";
            input.placeholder = `Option ${inputs.length + 1}`;
            container.appendChild(input);
        };

        window.sendPoll = async function() {
            const question = document.getElementById('poll-question').value.trim();
            const optionInputs = document.querySelectorAll('.poll-option-input');
            let options = [];
            optionInputs.forEach(inp => { if(inp.value.trim()) options.push({ text: inp.value.trim(), votes: {} }) });
            
            if(!question) return alert("Please ask a valid question.");
            if(options.length < 2) return alert("Please provide at least 2 options.");
            
            const isMultiple = document.getElementById('poll-multiple-toggle').checked;
            closePollModal();
            
            if (state.chatDisabled) return alert("Your chat privileges are disabled.");
            if (!currentChatId || currentChatId === 'camcash_official') return;
            const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
            
            const msgData = { 
                senderId: myId, user: myName, type: 'poll', 
                pollData: { question, options, isMultiple }, 
                status: 'sent', timestamp: firebase.database.ServerValue.TIMESTAMP 
            };
            
            await db.ref('messages/' + chatId).push(msgData);
            if(currentChatId !== 'global' && currentChatId !== myId) window.sendOneSignalPush(currentChatId, "New Poll 📊", `${myName} created a poll`, 'messages');
            playSendSound();
            scrollToBottom(false);
        };

        window.votePoll = async function(msgId, optIndex, isMultiple) {
            if(!currentChatId) return;
            const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
            const pollRef = db.ref(`messages/${chatId}/${msgId}/pollData/options`);
            
            pollRef.once('value', async snap => {
                const options = snap.val();
                if(!options) return;
                
                let updates = {};
                if (!isMultiple) {
                    options.forEach((opt, idx) => {
                        if (opt.votes && opt.votes[myId]) {
                            updates[`${idx}/votes/${myId}`] = null; 
                        }
                    });
                }
                
                if (options[optIndex].votes && options[optIndex].votes[myId]) {
                    updates[`${optIndex}/votes/${myId}`] = null; 
                } else {
                    updates[`${optIndex}/votes/${myId}`] = { name: myName, photoURL: state.photoURL || null };
                }
                
                await pollRef.update(updates);
            });
        };

        // --- FIREBASE CONFIG --- 
        const firebaseConfig = {
          apiKey: "AIzaSyDCF0NFmVFnEBtM_-Ey0fQRC5A-aoZUIqo",
          authDomain: "snapcash-5f6da.firebaseapp.com",
          databaseURL: "https://snapcash-5f6da-default-rtdb.firebaseio.com",
          projectId: "snapcash-5f6da",
          storageBucket: "snapcash-5f6da.firebasestorage.app",
          messagingSenderId: "273571883361",
          appId: "1:273571883361:web:0e3bba7e0dc434cb2c7d20",
          measurementId: "G-RWNEWDR51C"
        };
        
        let isFirebaseInitialized = false;
        document.addEventListener('DOMContentLoaded', () => {
            const checkInterval = setInterval(() => {
                try { 
                    if (typeof firebase !== 'undefined' && !isFirebaseInitialized) { 
                        firebase.initializeApp(firebaseConfig); 
                        db = firebase.database(); 
                        storage = firebase.storage(); 
                        isFirebaseInitialized = true;
                        fetchDynamicLogo();
                        clearInterval(checkInterval);
                    }
                } catch(e) { console.error("Firebase Init Error", e); }
            }, 100);
        });
        
        let db, storage;

        // --- FINGERPRINT JS INIT ---
        const fpPromise = typeof FingerprintJS !== 'undefined' ? FingerprintJS.load() : Promise.reject();
        async function getDeviceFingerprint() {
            try {
                const timeout = new Promise((_, reject) => setTimeout(() => reject('timeout'), 2500));
                const fp = await Promise.race([fpPromise, timeout]);
                const result = await fp.get();
                return result.visitorId;
            } catch(e) {
                console.warn("Fingerprint failed or timed out", e);
                return localStorage.getItem('device_id') || 'unknown_fp_' + Date.now();
            }
        }

        // --- CLOUDINARY UPLOAD IMPLEMENTATION ---
        async function uploadToCloudinary(file, resourceType = 'auto') {
            let uploadFile = file;
            if (file && file.type && file.type.startsWith('image/')) {
                uploadFile = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const img = new Image();
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            let w = img.width, h = img.height;
                            const MAX = 1280;
                            if (w > h && w > MAX) { h *= MAX/w; w = MAX; }
                            else if (h > MAX) { w *= MAX/h; h = MAX; }
                            canvas.width = w; canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            canvas.toBlob((b) => resolve(b ? b : file), 'image/jpeg', 0.85);
                        };
                        img.onerror = () => resolve(file);
                        img.src = e.target.result;
                    };
                    reader.onerror = () => resolve(file);
                    reader.readAsDataURL(file);
                });
            }

            const formData = new FormData();
            formData.append('file', uploadFile);
            formData.append('upload_preset', 'hfdmti3y'); 
            
            try {
                const response = await fetch(`https://api.cloudinary.com/v1_1/dflusu2q8/${resourceType}/upload`, { 
                    method: 'POST', 
                    body: formData 
                });
                const data = await response.json();
                if (data.secure_url) {
                    // Force auto-format and high compression for faster loading
                    return data.secure_url.replace('/upload/', '/upload/q_auto:eco,f_auto,w_auto,c_scale/');
                }
                throw new Error('Cloudinary Upload Failed: ' + (data.error ? data.error.message : 'Unknown Error'));
            } catch(e) {
                console.error(e);
                throw e;
            }
        }

        // --- MULTIPLE MEDIA SELECTION (WHATSAPP GALLERY STYLE) ---
        let pendingMediaFiles = [];
        let currentMultiMediaIndex = 0;
        let destructTimerValue = 0; 

        window.handleChatAttachment = function(input) {
            if(!currentChatId) {
                alert("Please open a valid personal chat to send media.");
                input.value = '';
                return;
            }
            if(currentChatId === 'camcash_official') {
                alert("Media cannot be sent here.");
                input.value = '';
                return;
            }

            if(input.files && input.files.length > 0) {
                pendingMediaFiles = [];
                for (let i = 0; i < input.files.length; i++) {
                    if(input.files[i].type.startsWith('video/')) {
                        alert("Video sharing is currently disabled by Admin.");
                    } else {
                        pendingMediaFiles.push(input.files[i]);
                    }
                }

                if (pendingMediaFiles.length === 0) {
                    input.value = '';
                    return;
                }

                currentMultiMediaIndex = 0;
                destructTimerValue = 0;
                
                document.getElementById('multi-media-caption').value = '';
                document.getElementById('destructive-icon-wrapper').classList.remove('bg-white', 'text-black', 'border-white');
                document.getElementById('destructive-timer-text').innerHTML = '<i class="fas fa-stopwatch"></i>';
                
                renderMultiMediaPreview();
                
                document.getElementById('multi-media-send-modal').classList.remove('hidden');
                document.getElementById('multi-media-send-modal').classList.add('flex');
            }
            input.value = ''; 
        };

        function renderMultiMediaPreview() {
            if(pendingMediaFiles.length === 0) return closeMultiMediaModal();
            
            const currentFile = pendingMediaFiles[currentMultiMediaIndex];
            const imgEl = document.getElementById('multi-preview-img');
            
            const fileUrl = URL.createObjectURL(currentFile);
            
            imgEl.src = fileUrl;
            imgEl.classList.remove('hidden');

            const thumbContainer = document.getElementById('multi-media-thumbnails');
            thumbContainer.innerHTML = pendingMediaFiles.map((file, idx) => {
                const url = URL.createObjectURL(file);
                const isActive = idx === currentMultiMediaIndex ? 'active' : '';
                return `<img src="${url}" class="w-12 h-12 rounded-lg object-cover cursor-pointer flex-shrink-0 media-preview-thumb ${isActive}" onclick="changeMultiMediaIndex(${idx})">`;
            }).join('');
        }

        window.changeMultiMediaIndex = function(idx) {
            currentMultiMediaIndex = idx;
            renderMultiMediaPreview();
        };

        window.closeMultiMediaModal = function() {
            document.getElementById('multi-media-send-modal').classList.add('hidden');
            document.getElementById('multi-media-send-modal').classList.remove('flex');
            pendingMediaFiles = [];
        };

        window.toggleMultiMediaDestructive = function() {
            const iconWrap = document.getElementById('destructive-icon-wrapper');
            const timerText = document.getElementById('destructive-timer-text');

            if (destructTimerValue === 0) destructTimerValue = 5;
            else if (destructTimerValue === 5) destructTimerValue = 10;
            else if (destructTimerValue === 10) destructTimerValue = 15;
            else destructTimerValue = 0;

            if(destructTimerValue > 0) {
                iconWrap.classList.add('bg-white', 'text-black', 'border-white');
                iconWrap.classList.remove('bg-black/50', 'text-white');
                timerText.innerText = destructTimerValue + 's';
                
                if (pendingMediaFiles.length > 1) {
                    alert("Destruct Mode allows only 1 image at a time. Extra images have been removed.");
                    pendingMediaFiles = [pendingMediaFiles[0]];
                    currentMultiMediaIndex = 0;
                    renderMultiMediaPreview();
                }
            } else {
                iconWrap.classList.remove('bg-white', 'text-black', 'border-white');
                iconWrap.classList.add('bg-black/50', 'text-white');
                timerText.innerHTML = '<i class="fas fa-stopwatch"></i>';
            }
        };

        window.sendMultiMedia = async function() {
            if (state.chatDisabled) return alert("Your chat has been disabled by Admin.");
            
            const caption = document.getElementById('multi-media-caption').value.trim();
            const btn = document.getElementById('btn-send-multimedia');
            const originalBtnHtml = btn.innerHTML;
            
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            btn.disabled = true;

            const inlineLoader = document.getElementById('chat-inline-loader');
            if(inlineLoader) {
                inlineLoader.classList.remove('hidden');
                inlineLoader.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i> Uploading ${pendingMediaFiles.length} File(s)...`;
            }

            closeMultiMediaModal(); 

            try {
                for (let i = 0; i < pendingMediaFiles.length; i++) {
                    let file = pendingMediaFiles[i];
                    let resourceType = file.type.startsWith('video/') || file.type.startsWith('audio/') ? 'video' : 'auto';
                    let rawType = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image';
                    
                    const url = await uploadToCloudinary(file, resourceType);

                    const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
                    
                    let msgData = {
                        senderId: myId,
                        user: myName,
                        mediaUrl: url,
                        timestamp: firebase.database.ServerValue.TIMESTAMP, 
                        status: 'sent'
                    };

                    if (destructTimerValue > 0) {
                        msgData.type = 'destruct_image';
                        msgData.destructTimer = destructTimerValue;
                        msgData.text = (i === 0 && caption) ? caption : `Sent a disappearing photo (${destructTimerValue}s) 💣`;
                    } else {
                        msgData.type = rawType;
                        msgData.text = (i === 0 && caption) ? caption : ''; 
                    }
                    
                    await db.ref('messages/' + chatId).push(msgData);
                }

                if (currentChatId && currentChatId !== myId && currentChatId !== 'global') {
                    window.sendOneSignalPush(currentChatId, "New Media", `${myName} sent you media.`, 'messages');
                }

                playSendSound();

                if(inlineLoader) {
                    inlineLoader.classList.replace('text-blue-600', 'text-green-600');
                    inlineLoader.classList.replace('bg-blue-50/80', 'bg-green-50/80');
                    inlineLoader.classList.replace('border-blue-100', 'border-green-100');
                    inlineLoader.innerHTML = '<i class="fas fa-check-circle"></i> Sent Successfully!';
                    setTimeout(() => {
                        inlineLoader.classList.add('hidden');
                        inlineLoader.classList.replace('text-green-600', 'text-blue-600');
                        inlineLoader.classList.replace('bg-green-50/80', 'bg-blue-50/80');
                        inlineLoader.classList.replace('border-green-100', 'border-blue-100');
                    }, 2500);
                }

            } catch(e) {
                alert("Media Upload failed: " + e.message);
                if(inlineLoader) inlineLoader.classList.add('hidden');
            } finally {
                btn.innerHTML = originalBtnHtml;
                btn.disabled = false;
                pendingMediaFiles = [];
            }
        };

        // --- IN-CHAT PINCH TO ZOOM & MEDIA PREVIEW ---
        let currentPreviewMediaUrl = null;
        let currentPreviewMediaType = null;
        let pZContainer = null;
        let pZImg = null;
        let initialPinchDistance = null;
        let currentPinchScale = 1;

        window.openChatMediaPreview = function(url, type, msgId) {
            currentPreviewMediaUrl = url;
            currentPreviewMediaType = type;
            
            const modal = document.getElementById('chat-media-preview-modal');
            const img = document.getElementById('chat-preview-img');
            const vid = document.getElementById('chat-preview-vid');
            pZContainer = document.getElementById('pinch-zoom-container');
            pZImg = img;
            
            currentPinchScale = 1;
            img.style.transform = `scale(1)`;
            
            if(type === 'video' || type === 'audio') {
                img.classList.add('hidden');
                vid.src = url;
                vid.classList.remove('hidden');
                vid.play().catch(e => console.log(e));
            } else {
                vid.classList.add('hidden');
                vid.pause();
                img.src = url;
                img.classList.remove('hidden');
            }
            
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        };

        window.closeChatMediaPreview = function() {
            const modal = document.getElementById('chat-media-preview-modal');
            const vid = document.getElementById('chat-preview-vid');
            vid.pause();
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        };

        window.handlePinchStart = function(e) {
            if (e.touches.length === 2) {
                e.preventDefault();
                initialPinchDistance = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        };

        window.handlePinchMove = function(e) {
            if (e.touches.length === 2 && initialPinchDistance) {
                e.preventDefault();
                const currentDistance = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const scaleDelta = currentDistance / initialPinchDistance;
                let newScale = currentPinchScale * scaleDelta;
                
                if(newScale < 1) newScale = 1;
                if(newScale > 4) newScale = 4;
                
                pZImg.style.transform = `scale(${newScale})`;
            }
        };

        window.handlePinchEnd = function(e) {
            if (e.touches.length < 2) {
                initialPinchDistance = null;
                const transformStr = pZImg.style.transform;
                const match = transformStr.match(/scale\(([^)]+)\)/);
                if(match) {
                    currentPinchScale = parseFloat(match[1]);
                }
            }
        };
        
        async function downloadMediaToDevice(url, type) {
            if(!url) return;
            try {
                const response = await fetch(url);
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = blobUrl;
                a.download = `CamCash_Media_${Date.now()}.${type === 'video' ? 'mp4' : 'jpg'}`;
                document.body.appendChild(a);
                a.click();
                
                window.URL.revokeObjectURL(blobUrl);
                alert("Media saved to device!");
            } catch (err) {
                alert("Error downloading media: " + err.message);
                window.open(url, '_blank');
            }
        }
        
        window.downloadActiveMedia = function() {
            if(activeActionMsgId && currentChatId) {
                 const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
                 db.ref(`messages/${chatId}/${activeActionMsgId}`).once('value').then(snap => {
                     const m = snap.val();
                     if(m && m.mediaUrl && m.type !== 'snap' && m.type !== 'destruct_image') {
                         downloadMediaToDevice(m.mediaUrl, m.type);
                         closeMessageActions();
                     } else {
                         alert("Cannot save this type of message.");
                     }
                 });
            }
        };

        // --- NEW UPDATED PUSH LOGIC FOR /api/notifications/send ---
        window.sendOneSignalPush = async function(targetUid, title, message, prefType) {
            try {
                if (!db) return;
                const snap = await db.ref('users/' + targetUid).once('value');
                if (!snap.exists()) return;
                
                const userData = snap.val();
                
                const prefs = (userData.settings && userData.settings.notifications) ? userData.settings.notifications : {
                    messages: true, admin_updates: true, photo_approved: true, payment_success: true, likes: true, withdrawals: true
                };
                
                if (prefType === 'messages' && prefs.messages === false) return;
                if (prefType === 'admin_updates' && prefs.admin_updates === false) return;
                if (prefType === 'payment_success' && prefs.payment_success === false) return;
                if (prefType === 'withdrawals' && prefs.withdrawals === false) return;
                if (prefType === 'likes' && prefs.likes === false) return;
                if (prefType === 'photo_approved' && prefs.photo_approved === false) return;

                if (userData.oneSignalPlayerId) {
                    console.log("Sending Push to:", userData.oneSignalPlayerId);
                    const response = await fetch("https://camcash-backendpn.vercel.app/api/notifications/send", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            playerId: userData.oneSignalPlayerId,
                            title: title,
                            message: message
                        })
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                }
            } catch (err) {
                console.error("Custom backend push failed:", err);
                showSystemNotification("Notification Error", "Push notification bhejne mein error aayi.", "error");
            }
        };

        // --- ANTI-FAKE & ANTI-FRAUD SYSTEM ---
        const Fingerprint = {
            getDeviceId: async function() {
               try {
                   const fp = await getDeviceFingerprint();
                   if(fp) {
                       localStorage.setItem('device_id', fp);
                       return fp;
                   }
               } catch(e) {}

                let did = localStorage.getItem('device_id');
                if(!did) {
                    did = 'dev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                    localStorage.setItem('device_id', did);
                }
                return did;
            },
            
            getIp: async function() {
                try {
                    const res = await fetch('https://api.ipify.org?format=json');
                    const data = await res.json();
                    return data.ip.replace(/\./g, '_');
                } catch(e) {
                    return 'unknown_ip';
                }
            }
        };

        const SecurityEngine = {
            checkVPN: async function() {
                try {
                    // Step 1: Fetch Real IP for AbuseIPDB analysis
                    const ipRes = await fetch('https://api.ipify.org?format=json');
                    const ipData = await ipRes.json();
                    const rawIp = ipData.ip;

                    // Step 2: AbuseIPDB Professional Confidence Check
                    const abuseRes = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${rawIp}&maxAgeInDays=90&verbose`, {
                        headers: { 
                            'Key': '58f853a1536f8fe84923aa13e8b4edf11a1f1d6e4553ce73b30689da5cdb5726d40351e39fea7d6d',
                            'Accept': 'application/json'
                        }
                    });
                    const abuseData = await abuseRes.json();
                    const abuseScore = (abuseData && abuseData.data) ? abuseData.data.abuseConfidenceScore : 0;

                    // Step 3: Heuristic VPN Check via ipapi
                    const res = await fetch('https://ipapi.co/json/');
                    const data = await res.json();
                    const vpnKeywords = ['vpn', 'proxy', 'hosting', 'datacenter', 'cloud', 'server', 'dedicated', 'm247', 'packet', 'digitalocean', 'linode', 'ovh', 'vultr'];
                    const org = (data.org || '').toLowerCase();
                    const browserTZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
                    const isTZMismatch = data.timezone && data.timezone !== browserTZ;

                    // Enforce blocking if Abuse Score > 70 or VPN detected
                    if (abuseScore >= 70 || vpnKeywords.some(key => org.includes(key)) || isTZMismatch) {
                        let reason = "High Risk Security Detected";
                        if (abuseScore >= 70) reason = `IP Abuse Confidence Score: ${abuseScore}% (Malicious)`;
                        else if (isTZMismatch) reason = "Location/Timezone Fraud Detected";
                        else reason = "VPN/Proxy/Hosting Network Detected";
                        
                        console.error("Anti-Fraud Triggered:", reason);
                        return { isVPN: true, reason: reason };
                    }
                    return { isVPN: false };
                } catch (e) {
                    return { isVPN: false };
                }
            },

            validateDeviceSession: async function(uid, deviceId) {
                if (!deviceId) return { allowed: true };
                const snap = await db.ref(`device_registrations/${deviceId}`).once('value');
                if (snap.exists() && snap.val() !== uid) {
                    return { allowed: false, error: "DEVICE_LOCKED_TO_OTHER_ACCOUNT" };
                }
                return { allowed: true };
            }
        };

        // --- STATE & CONFIG --- 
        let myId = null; let currentGroupId = null;
        let myName = null;
        let myColor = null;
        let userRef = null;
        let globalChatRef = null;
        let officialChatRef = null;
        let activeContextId = null; 
        let activeDpId = null;
        let activeDpName = null;
        let messagesToDeleteOnExit = []; 
        let forwardMsgData = null;
        let isForwardingMode = false;
        let scheduledUnlockDelay = 0;
        let currentChatDataRaw = null;
        const messageObserver = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) e.target.classList.add('rendered');
            });
        }, { rootMargin: '300px' });
        
        let appConfig = { 
            appUrl: 'https://camcash.pro',
            minWithdrawal: 300, 
            logoUrl: null,
            videoAdUrl: null,
            earningEnabled: true, 
            cameraEnabled: true,
            signupReward: 0,
            maxSnapsPerFriend: 5,
            premiumEnabled: true,
            freePlanEnabled: true, 
            maintenance: { active: false, msg: "App is under maintenance.", apkLink: "" },
            modules: { chat: true, wallet: true, deposit: true, withdraw: true },
            popupAd: { active: false, html: "", targetScreen: "all" },
            chatConfig: { bgUrl: "", bgColor: "", sentBubbleColor: "", receivedBubbleColor: "", bubbleTextColor: "", bubbleFontSize: "", messageAdHtml: "", messageAdEnabled: false, messageAdFrequency: 5 },
            policyHtml: "",
            aboutHtml: ""
        };

        let isDarkTheme = false;
        let isMultiSelectMode = false;
        let showAllTxns = false;
        let selectedMessages = new Set();
        let lastChatTap = 0; 

        let isAppReadyForNotifs = false;
        let currentTxnFilter = 'all';
        let knownWithdrawals = {};

        let state = {
            balance: 0.00, 
            activePlan: 'basic', myLocation: null, friends: [], requests: [], referredBy: null, lastBonusClaim: null,
            deviceId: null,
            communityUsers: [], pendingRender_friends: false, broadcastNotifs: [], blockedUsers: {}, plans: [ 
                { id: 'basic', name: 'Basic Tier', price: 0, limit: 3, earn: 1.50, desc: "Perfect for starters", validity: 30, maxCap: 500, refCap: 200, restrictions: ["No Self-Chat Earning"] }, 

                { id: 'gold', name: 'Elite Gold', price: 149, limit: 10, earn: 3.50, desc: "For Pro CamCashers", validity: 30, maxCap: 1200, refCap: 1000 },
                { id: 'power_pro', name: 'Power Pro', price: 499, limit: 16, earn: 2.50, desc: "High Volume Earning", validity: 45, maxCap: 1900, refCap: 5000 },
                { id: 'elite_max', name: 'Elite Max', price: 1199, limit: 24, earn: 2.30, desc: "Supreme VIP Experience", validity: 60, maxCap: 3300, refCap: 15000 } 
            ], 
            transactions: [], cloudFiles: [], photoURL: null, isPrivate: false, notifEnabled: true,
            upiId: '', qrUrl: '',
            totalSnaps: 0, referralIncome: 0.00, lastBatchTime: 0, currentBatchCount: 0, dailySnapCount: 0, lastSnapDate: "",
            planActivatedAt: 0, planSnaps: 0, planEarnings: 0,
            lastMessages: {},
            unreadCounts: {},
            onlineStatuses: {},
            typingStatuses: {},
            chattingWithOther: {}, 
            replyTo: null,
            lastBroadcastSeen: 0,
            voiceEffects: [],
            notifications: {
                messages: true, admin_updates: true, photo_approved: true,
                payment_success: true, likes: true, withdrawals: true, send_sound: true, send_sound_type: 'pop', receive_sound: true,
                show_chat_activity: false 
            },
            isBanned: false,
            chatDisabled: false,
            earningDisabled: false,
            locallyDeletedMessages: new Set(),
            joinedAt: 0,
            myReferralCode: ''
        };

        function fetchDynamicLogo() {
            db.ref('admin_settings/app_config/logoUrl').once('value').then(snap => {
                if(snap.exists() && snap.val()) {
                    appConfig.logoUrl = snap.val();
                    const authLogoImg = document.getElementById('auth-logo-img');
                    const authLogoIcon = document.getElementById('auth-logo-icon');
                    const splashLogoImg = document.getElementById('splash-logo-img');
                    const splashLogoIcon = document.getElementById('splash-logo-icon');
                    
                    if(authLogoImg) { authLogoImg.src = appConfig.logoUrl; authLogoImg.classList.remove('hidden'); authLogoIcon.classList.add('hidden'); }
                    if(splashLogoImg) { splashLogoImg.src = appConfig.logoUrl; splashLogoImg.classList.remove('hidden'); splashLogoIcon.classList.add('hidden'); }
                }
            });
        }

        const EarningEngine = {
            canSendSnap: function(recipientId) { 
                if (state.earningDisabled === true) {
                    return { allowed: false, reason: "Your earning capability has been restricted by Admin." };
                }

                const plan = state.plans.find(p => p.id === state.activePlan);
                if (!plan) return { allowed: false, reason: "No active plan found." };

                const now = Date.now();
                const expiryTime = state.planActivatedAt + (plan.validity * 24 * 60 * 60 * 1000);
                if (now > expiryTime && state.activePlan !== 'basic') {
                    return { allowed: false, reason: "Your plan has expired. Please upgrade." };
                }

                const today = new Date().toLocaleDateString('en-CA');
                let currentDailyCount = state.dailySnapCount;
                
                if (state.lastSnapDate !== today) {
                    currentDailyCount = 0;
                }

                if (currentDailyCount >= plan.limit) {
                    return { allowed: false, reason: `⚠️ Warning: Daily limit of ${plan.limit} cams reached for your ${plan.name} plan. Wait until tomorrow to earn more.` };
                }
                
                if(recipientId) {
                    const friend = state.friends.find(f => f.id === recipientId);
                    if(friend) {
                        const snapsSentToday = friend.snapsSentToday || 0;
                        const lastSentDate = friend.lastSnapSentDate || '';
                        
                        let todayCount = snapsSentToday;
                        if(lastSentDate !== today) todayCount = 0;
                        
                        const perFriendLimit = appConfig.maxSnapsPerFriend || 5;
                        if(todayCount >= perFriendLimit) {
                            return { allowed: false, reason: `⚠️ You hit the limit of ${perFriendLimit} cams for this friend today. Try another friend to keep earning!` };
                        }
                    }
                }

                return { allowed: true, dailyCount: currentDailyCount, today: today };
            },

            processReward: async function(senderId, recipientId, rewardAmt) {
                if (appConfig.earningEnabled === false) return null;
                if (state.earningDisabled === true) return null;      
                if(senderId === recipientId) return null;

                try {
                    const senderSnap = await db.ref(`users/${senderId}`).once('value');
                    if (senderSnap.exists()) {
                        const senderData = senderSnap.val();
                        if (senderData.deviceId && state.deviceId && senderData.deviceId === state.deviceId) {
                            console.error("AI SYSTEM: Self-chat fraud detected.");
                            await db.ref(`users/${recipientId}`).update({ balance: 0, isBanned: true });
                            await db.ref(`users/${senderId}`).update({ balance: 0, isBanned: true });
                            
                            alert("🚨 AI ANTI-FRAUD ALERT: Self-Chat fraud detected from the same device! Both accounts have been BANNED permanently and balances reset to ZERO.");
                            
                            state.isBanned = true;
                            showBanScreen();
                            return null;
                        }
                    }
                } catch(e) { console.error("AI Fraud Check Failed", e); }

                const senderRef = db.ref(`users/${senderId}`);
                const tx = await senderRef.transaction((userData) => {
                    if (userData) {
                        const currentBal = userData.balance || 0;
                        const currentPlanSnaps = userData.planSnaps || 0;
                        const currentPlanEarn = userData.planEarnings || 0;
                        const totalSnaps = userData.snapCount || 0;

                        userData.balance = currentBal + rewardAmt;
                        userData.planSnaps = currentPlanSnaps + 1;
                        userData.planEarnings = currentPlanEarn + rewardAmt;
                        userData.snapCount = totalSnaps + 1;

                        if (userData.friends && userData.friends[recipientId]) {
                            userData.friends[recipientId].totalEarned = (userData.friends[recipientId].totalEarned || 0) + rewardAmt;
                            userData.friends[recipientId].snapsViewed = (userData.friends[recipientId].snapsViewed || 0) + 1;
                        }

                        const txnId = 'txn_' + Date.now();
                        if (!userData.transactions) userData.transactions = {};
                        userData.transactions[txnId] = {
                            title: 'Cam Reward Credited',
                            amt: rewardAmt.toFixed(2),
                            type: 'plus', 
                            date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
                            ts: Date.now()
                        };
                    }
                    return userData;
                });
                
                if (tx.committed && rewardAmt > 0) {
                    window.sendOneSignalPush(senderId, "Money Credited! 💸", "+₹" + rewardAmt.toFixed(2) + " earned from your Cam!", 'payment_success');
                }
                return tx;
            },

            getPlanExpiryStatus: function() {
                const plan = state.plans.find(p => p.id === state.activePlan);
                if (!plan || state.activePlan === 'basic') return "Lifetime Access";
                
                const expiryTime = state.planActivatedAt + (plan.validity * 24 * 60 * 60 * 1000);
                const diff = expiryTime - Date.now();
                
                if (diff <= 0) return "Expired";
                
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                
                return `${days}d ${hours}h remaining`;
            }
        };

        let editorState = {
            activeFilter: 'none', currentBlob: null, currentType: 'image', 
            selectedRecipients: [], aiBonus: 0, isCropped: false, selectedTextId: null 
        };
        
        let isAIEnabled = false, currentMode = 'photo', mediaRecorder, recordedChunks = [], isRecording = false, streamRef = null, currentFacingMode = 'user', cropperInstance = null;
        let currentChatId = null;
        let depositScreenshotFile = null;

        const filters = [ 
            { name: 'Normal', value: 'none' }, 
            { name: 'B&W', value: 'grayscale(1)' }, 
            { name: 'Warm', value: 'sepia(0.5)' }, 
            { name: 'Cool', value: 'hue-rotate(180deg)' }, 
            { name: 'Vivid', value: 'contrast(1.5)' }, 
            { name: 'Fade', value: 'opacity(0.7)' } 
        ];

        // --- Presence & Typing V1.1.2 ---
        let myPresenceRef;
        let chatPresenceListener;
        let typingTimer;

        function setupPresence() {
            const connectedRef = db.ref('.info/connected');
            myPresenceRef = db.ref(`users/${myId}/presence`);
            connectedRef.on('value', snap => {
                if(snap.val() === true && myId) {
                    myPresenceRef.onDisconnect().set({ state: 'offline', last_changed: firebase.database.ServerValue.TIMESTAMP });
                    myPresenceRef.set({ 
                        state: 'online', 
                        last_changed: firebase.database.ServerValue.TIMESTAMP, 
                        typingTo: false,
                        show_chat_activity: state.notifications.show_chat_activity || false 
                    });
                }
            });

            document.getElementById('msg-input').addEventListener('focus', () => {
                setTimeout(() => scrollToBottom(true), 300);
            });

            document.getElementById('msg-input').addEventListener('input', () => {
                if(!currentChatId || currentChatId === 'global' || currentChatId === 'camcash_official') return;
                myPresenceRef.update({ typingTo: currentChatId });
                clearTimeout(typingTimer);
                typingTimer = setTimeout(() => {
                    myPresenceRef.update({ typingTo: false });
                }, 2000);
            });
        }
        // --- End Presence ---

        function showSystemNotification(title, desc, type = 'info', customIcon = null) {
            const notif = document.getElementById('sys-notif');
            const tEl = document.getElementById('sys-notif-title');
            const dEl = document.getElementById('sys-notif-desc');
            const iEl = document.getElementById('sys-notif-icon');

            if(!notif || !tEl || !dEl || !iEl) return;

            tEl.innerText = title;
            dEl.innerText = desc;

            if (customIcon) {
                iEl.className = 'w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shadow-inner bg-gray-100';
                iEl.innerHTML = `<img src="${customIcon}" class="w-full h-full object-cover">`;
                notif.style.borderLeftColor = 'var(--theme-dark-blue)';
            } else if(type === 'success') {
                iEl.className = 'w-10 h-10 rounded-full bg-green-100 text-green-500 flex items-center justify-center text-lg shadow-sm';
                iEl.innerHTML = '<i class="fas fa-check-circle"></i>';
                notif.style.borderLeftColor = '#10b981';
            } else if(type === 'error') {
                iEl.className = 'w-10 h-10 rounded-full bg-red-100 text-red-500 flex items-center justify-center text-lg shadow-sm';
                iEl.innerHTML = '<i class="fas fa-times-circle"></i>';
                notif.style.borderLeftColor = '#ef4444';
            } else {
                iEl.className = 'w-10 h-10 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center text-lg shadow-sm';
                iEl.innerHTML = '<i class="fas fa-bell"></i>';
                notif.style.borderLeftColor = 'var(--theme-dark-blue)';
            }

            notif.classList.add('show');
            setTimeout(() => {
                notif.classList.remove('show');
            }, 4500);
        }

        // --- Custom Request Notification ---
        function showRequestNotif(userId, name, photoURL) {
            const existing = document.getElementById('req-app-notif');
            if(existing) existing.remove();
            const notif = document.createElement('div');
            notif.id = 'req-app-notif';
            notif.className = "fixed top-20 left-4 right-4 z-[6000] glass p-4 rounded-[1.5rem] shadow-2xl flex items-center gap-4 animate-[fadeIn_0.3s] border border-blue-200 cursor-pointer pointer-events-auto bg-white/95 backdrop-blur-md";
            
            const dpSrc = getAvatarUrl(name, photoURL);
            
            notif.innerHTML = `
                <div class="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold overflow-hidden shadow-inner shrink-0">
                    <img src="${dpSrc}" class="w-full h-full object-cover">
                </div>
                <div class="flex-1 overflow-hidden">
                    <p class="text-sm font-black text-gray-800">${name}</p>
                    <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-0.5">Sent a friend request</p>
                </div>
                <button class="bg-blue-600 text-white text-xs font-black tracking-widest uppercase px-4 py-2.5 rounded-xl shadow-md active:scale-95 transition" onclick="event.stopPropagation(); openFullProfile('${userId}')">View</button>
            `;
            notif.onclick = () => { notif.remove(); openFullProfile(userId); };
            document.body.appendChild(notif);
            setTimeout(() => { if(notif) { notif.style.opacity = '0'; setTimeout(() => notif.remove(), 300); } }, 6000);
        }

        window.setupWithdrawalListener = function() {
            if(!db || !myId) return;
            db.ref('admin_requests/withdrawals').orderByChild('uid').equalTo(myId).on('value', snap => {
                const reqs = snap.val();
                let pendingTotal = 0;
                if(reqs) {
                    Object.entries(reqs).forEach(([key, val]) => {
                        if (isAppReadyForNotifs && knownWithdrawals[key] && knownWithdrawals[key] !== val.status) {
                            if (val.status === 'approved' && state.notifications.withdrawals) {
                                showSystemNotification('Withdrawal Approved! ✅', `Your request for ₹${val.amount} is successful.`, 'success');
                                window.sendOneSignalPush(myId, 'Withdrawal Approved! ✅', `Your request for ₹${val.amount} is successful.`, 'withdrawals');
                            }
                            if (val.status === 'rejected' && state.notifications.withdrawals) {
                                showSystemNotification('Withdrawal Failed ❌', `Your request for ₹${val.amount} was rejected.`, 'error');
                                window.sendOneSignalPush(myId, 'Withdrawal Failed ❌', `Your request for ₹${val.amount} was rejected.`, 'withdrawals');
                            }
                        }
                        knownWithdrawals[key] = val.status;
                        if(val.status === 'pending') pendingTotal += parseFloat(val.amount);
                    });
                }
                
                const pendingSec = document.getElementById('pending-withdraw-section');
                const pendingAmt = document.getElementById('pending-withdraw-amt');
                if(pendingTotal > 0) {
                    if(pendingSec) pendingSec.classList.remove('hidden');
                    if(pendingSec) pendingSec.classList.add('flex');
                    if(pendingAmt) pendingAmt.innerText = pendingTotal.toFixed(2);
                } else {
                    if(pendingSec) pendingSec.classList.add('hidden');
                    if(pendingSec) pendingSec.classList.remove('flex');
                }
            });
        };

        window.toggleWalletActivityLimit = function() {
        showAllTxns = !showAllTxns;
        renderTxnHistory();
    };

    window.filterTransactions = function(filter) {
            currentTxnFilter = filter;
            document.querySelectorAll('.txn-filter-btn').forEach(b => {
                b.classList.remove('active');
                if(b.innerText.toLowerCase() === filter) b.classList.add('active');
            });
            updateUI(); 
        };

        window.renderWalletGraph = function(timeframe = 'weekly') {
            const graph = document.getElementById('wallet-graph');
            if(!graph) return;
            
            const numBars = timeframe === 'weekly' ? 7 : 12; 
            let data = new Array(numBars).fill(0);
            
            const now = Date.now();
            const dayMs = 24 * 60 * 60 * 1000;
            
            state.transactions.forEach(t => {
                if(t.type === 'plus') {
                    const tTime = t.ts || now; 
                    const diffDays = Math.floor((now - tTime) / dayMs);
                    
                    if(timeframe === 'weekly' && diffDays < 7) {
                        data[6 - diffDays] += parseFloat(t.amt || 0);
                    } else if(timeframe === 'monthly') {
                        const diffWeeks = Math.floor(diffDays / 7);
                        if(diffWeeks < 12) {
                            data[11 - diffWeeks] += parseFloat(t.amt || 0);
                        }
                    }
                }
            });
            
            const maxVal = Math.max(...data, 10); 
            const barWidth = timeframe === 'weekly' ? 'flex: 1;' : 'flex: 1; min-width: 15px;';
            
            const bars = data.map(val => {
                const h = Math.max((val / maxVal) * 100, 5); 
                return `<div class="bar bg-gradient-to-t from-[#00b4ff] to-[#0077ff] shadow-sm relative group cursor-pointer graph-bar-wrapper transition-all duration-500 hover:opacity-80" style="${barWidth} height: ${h}%"><span class="absolute -top-6 left-1/2 transform -translate-x-1/2 text-[9px] font-black text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-white px-1.5 py-0.5 rounded shadow-sm border border-gray-100">₹${val.toFixed(0)}</span></div>`;
            });
            
            graph.innerHTML = bars.join('');
        };

        window.checkSavedAccount = function() {
            const sUid = localStorage.getItem('camcash_saved_uid');
            const sName = localStorage.getItem('camcash_saved_name');
            const sPhoto = localStorage.getItem('camcash_saved_photo');
            const sColor = localStorage.getItem('camcash_saved_color');

            if(sUid && sName) {
                document.getElementById('saved-account-card').classList.remove('hidden');
                document.getElementById('saved-name').innerText = sName;
                const dpEl = document.getElementById('saved-dp');
                
                const displayPhoto = getAvatarUrl(sName, sPhoto);
                dpEl.innerHTML = `<img src="${displayPhoto}" class="w-full h-full object-cover">`;
                dpEl.className = `w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-black mb-3 overflow-hidden border-[3px] border-white shadow-lg bg-blue-100`;

            } else {
                document.getElementById('saved-account-card').classList.add('hidden');
            }
        };

        window.showAuthForm = function(type) {
            document.getElementById('auth-intro-view').classList.add('hidden');
            if(type === 'login') {
                document.getElementById('form-login').classList.remove('hidden');
            } else {
                document.getElementById('form-register').classList.remove('hidden');
            }
        };

        window.backToAuthHome = function() {
            document.getElementById('form-login').classList.add('hidden');
            document.getElementById('form-register').classList.add('hidden');
            document.getElementById('auth-intro-view').classList.remove('hidden');
        };

        window.handleSavedLogin = function() {
            const sName = localStorage.getItem('camcash_saved_name');
            const sPass = localStorage.getItem('camcash_saved_pass');
            if(sName) {
                document.getElementById('login-user').value = sName;
                if(sPass) {
                    document.getElementById('login-pass').value = sPass;
                    const btn = document.getElementById('btn-quick-login');
                    if(btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
                    handleLogin();
                } else {
                    showAuthForm('login');
                    setTimeout(() => document.getElementById('login-pass').focus(), 100);
                }
            }
        };

        window.clearSavedAccount = function() {
            localStorage.removeItem('camcash_saved_uid');
            localStorage.removeItem('camcash_saved_name');
            localStorage.removeItem('camcash_saved_photo');
            localStorage.removeItem('camcash_saved_color');
            localStorage.removeItem('camcash_saved_pass');
            checkSavedAccount();
        };

        // Dynamic Script Loader for non-critical assets
        function loadExternalScripts() {
            const scripts = [
                'https://cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@3/dist/fp.min.js',
                'https://cdn.onesignal.com/sdks/OneSignalSDK.js'
            ];
            scripts.forEach(src => {
                const script = document.createElement('script');
                script.src = src;
                script.defer = true;
                document.body.appendChild(script);
            });
        }

        window.onload = () => {
            const cachedUid = localStorage.getItem('camcash_uid');
            if(cachedUid) {
                myId = cachedUid;
                myName = localStorage.getItem('camcash_name');
                
                // Trigger Preloader immediately
                preloadEssentialAssets();
                myColor = localStorage.getItem('camcash_color');
                state.photoURL = localStorage.getItem('camcash_photo');
                document.getElementById('auth-screen').style.display = 'none';
                document.getElementById('splash').style.display = 'flex';
                
                let attempts = 0;
                const checkInterval = setInterval(() => {
                    attempts++;
                    if (typeof firebase !== 'undefined' && firebase.apps.length) {
                        clearInterval(checkInterval);
                        initApp();
                        loadExternalScripts();
                    } else if (attempts > 40) { // Reduced timeout
                        clearInterval(checkInterval);
                        console.error("Firebase SDK failed to load.");
                        const loader = document.getElementById("appLoader");
                        if(loader){ loader.style.opacity = "0"; setTimeout(() => loader.style.display = "none", 300); }
                        document.getElementById('splash').style.display = 'none';
                        document.getElementById('auth-screen').style.display = 'flex';
                        checkSavedAccount();
                    }
                }, 50); // Faster polling
            } else {
                document.getElementById('splash').style.display = 'none';
                document.getElementById('auth-screen').style.display = 'flex';
                checkSavedAccount();
                const loader = document.getElementById("appLoader");
                if(loader){ loader.style.opacity = "0"; setTimeout(() => loader.style.display = "none", 300); }
            }

            // POPSTATE (HARDWARE BACK BUTTON) HANDLING
            window.addEventListener('popstate', (event) => {
                document.getElementById('popup-ad-modal').classList.add('hidden'); 
                
                let modalClosed = false;
                const closeIfActive = (id, classToCheck, closeFunc) => {
                    const el = document.getElementById(id);
                    if(el && el.classList.contains(classToCheck)) {
                        closeFunc();
                        modalClosed = true;
                    }
                };

                closeIfActive('chat-media-preview-modal', 'flex', closeChatMediaPreview);
                closeIfActive('multi-media-send-modal', 'flex', closeMultiMediaModal);
                closeIfActive('cam-viewer-modal', 'flex', closeCamViewer);
                closeIfActive('dp-crop-modal', 'flex', closeDpCrop);
                closeIfActive('dp-view-modal', 'flex', closeDPView);
                closeIfActive('send-selection-modal', 'flex', closeSendSelection);
                closeIfActive('withdraw-modal', 'flex', closeWithdrawModal);
                closeIfActive('deposit-modal', 'flex', closeDepositModal);
                closeIfActive('search-modal', 'flex', closeSearchModal);
                closeIfActive('giphy-modal', 'flex', closeGiphyModal);
                closeIfActive('gif-preview-modal', 'flex', closeGifPreview);
                closeIfActive('voice-preview-modal', 'flex', closeVoicePreview);
                closeIfActive('poll-modal', 'flex', closePollModal);
                closeIfActive('full-profile-modal', 'flex', closeFullProfile);
                closeIfActive('preview-screen', 'flex', closePreview); 
                closeIfActive('secret-stats-modal', 'flex', closeSecretStats);
                closeIfActive('chat-room', 'active-smooth-chat', closeChatRoom);
                
                if(modalClosed) {
                    if(event.state && event.state.screen) {
                        history.pushState({screen: event.state.screen}, null, `#${event.state.screen}`);
                    } else {
                        history.pushState({screen: 'chats'}, null, '#chats');
                    }
                    return;
                }

                if(event.state && event.state.screen) {
                    showScreen(event.state.screen, false); 
                } else {
                    showScreen('chats', false);
                }
            });

            // Chat Scroll to Bottom FAB Logic
            const chatMsgs = document.getElementById('chat-messages');
            if(chatMsgs) {
                chatMsgs.addEventListener('scroll', function() {
                    const fab = document.getElementById('chat-scroll-fab');
                    if (this.scrollHeight - this.scrollTop - this.clientHeight > 200) {
                        fab.classList.remove('hidden');
                    } else {
                        fab.classList.add('hidden');
                    }
                });
            }

            const hash = window.location.hash.substring(1);
            if(hash && hash !== 'auth-screen' && hash !== 'splash') {
                setTimeout(() => showScreen(hash), 1500);
            }
            setTimeout(() => {
                const loader = document.getElementById("appLoader");
                const splash = document.getElementById("splash");
                if(loader && loader.style.display !== 'none') {
                    loader.style.opacity = "0";
                    setTimeout(() => loader.style.display = "none", 300);
                }
                if(splash) splash.style.display = 'none';
                if(!document.querySelector('.screen.active') && cachedUid) showScreen('chats');
            }, 6000);
        };

    let obBlob = null;
    window.handleObDp = function(input) {
        if(input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.getElementById('ob-dp-preview');
                img.src = e.target.result;
                img.classList.remove('hidden');
                document.getElementById('ob-dp-icon').classList.add('hidden');
            };
            reader.readAsDataURL(input.files[0]);
            obBlob = input.files[0];
        }
    };

    window.nextObStep = function(step) {
        document.getElementById('ob-step-1').classList.add('hidden');
        document.getElementById('ob-step-2').classList.add('hidden');
        document.getElementById('ob-step-3').classList.add('hidden');
        document.getElementById('ob-step-' + step).classList.remove('hidden');
    };

    window.finishOnboarding = async function() {
        const btn = document.querySelector('#ob-step-3 button');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Setting up...';
        btn.disabled = true;

        try {
            const bioText = document.getElementById('ob-bio').value.trim();
            let updates = {};
            if(bioText) {
                updates.bio = bioText;
                state.bio = bioText;
            }
            if(obBlob) {
                const url = await uploadToCloudinary(obBlob, 'image');
                updates.photoURL = url;
                state.photoURL = url;
                localStorage.setItem('camcash_photo', url);
            }
            
            if(Object.keys(updates).length > 0) {
                await db.ref('users/' + myId).update(updates);
            }

            document.getElementById('onboarding-screen').classList.add('translate-x-full');
            setTimeout(() => {
                document.getElementById('onboarding-screen').classList.add('hidden');
                document.getElementById('splash').classList.remove('hidden');
                document.getElementById('splash').style.display = 'flex';
                initApp().then(() => {
                    setTimeout(() => {
                        showScreen('plans');
                        alert("Welcome to CamCash! Please activate your earning plan to start sending cams and earning money. 🚀");
                    }, 2000);
                });
            }, 300);
        } catch(e) {
            alert("Error: " + e.message);
            btn.innerHTML = 'Start Earning 🚀';
            btn.disabled = false;
        }
    };

    async function uploadVideoToFirebase(blob) {
        if (!storage) throw new Error("Firebase Storage not initialized.");
        const videoRef = storage.ref().child(`kyc_videos/${myId}_${Date.now()}.webm`);
        await videoRef.put(blob, { contentType: 'video/webm' });
        return await videoRef.getDownloadURL();
    }

    window.togglePassword = function(id, el) { 
        const input = document.getElementById(id);
        if (input && input.type === 'password') {
            input.type = 'text';
            el.classList.replace('fa-eye', 'fa-eye-slash');
        } else if (input) {
            input.type = 'password';
            el.classList.replace('fa-eye-slash', 'fa-eye');
        }
    };

    window.handleDPClick = function() { 
        if (state.photoURL || myName) {
            viewFullDP(state.photoURL, myName, myColor, myId);
        } else {
            document.getElementById('profile-upload').click();
        }
    };

    window.viewFullDP = function(src, name = 'Profile Photo', color = 'bg-blue-500', targetId = null) {
        activeDpId = targetId;
        activeDpName = name;
        
        const modal = document.getElementById('dp-view-modal');
        const card = document.getElementById('dp-premium-card-wrapper');
        const img = document.getElementById('full-dp-img');
        const nameEl = document.getElementById('dp-view-name');
        
        if(nameEl) nameEl.innerText = name;
        modal.style.backdropFilter = 'none';

        const dpSrc = getAvatarUrl(name, src);
        img.src = dpSrc;
        img.classList.remove('hidden');

        if(targetId && targetId !== myId && targetId !== 'camcash_official' && targetId !== 'global') {
            db.ref(`users/${targetId}/secret_views`).push({
                viewerId: myId,
                viewerName: myName,
                ts: firebase.database.ServerValue.TIMESTAMP
            });
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
        requestAnimationFrame(() => {
            card.classList.add('active-dp');
        });
    };

    window.closeDPView = function() {
        const modal = document.getElementById('dp-view-modal');
        const card = document.getElementById('dp-premium-card-wrapper');
        card.classList.remove('active-dp');
        setTimeout(() => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            activeDpId = null;
        }, 150);
    };

    let checkTimeout;
    window.checkUsername = function(val) { 
        const msg = document.getElementById('user-check-msg');
        const icon = document.getElementById('reg-user-icon');
        clearTimeout(checkTimeout);
        if(val.length < 3) {
            msg.innerText = ''; icon.className = 'fas fa-at input-icon';
            return;
        }
        msg.innerText = 'Checking...';
        msg.className = 'text-[9px] ml-2 -mt-3 font-bold h-3 text-blue-500 uppercase tracking-widest';
        checkTimeout = setTimeout(() => {
            db.ref('usernames/' + val).once('value').then(snap => {
                if(snap.exists()) {
                    msg.innerText = 'Username taken ❌';
                    msg.className = 'text-[9px] ml-2 -mt-3 font-bold h-3 text-red-500 uppercase tracking-widest';
                    icon.className = 'fas fa-times-circle input-icon text-red-500';
                } else {
                    msg.innerText = 'Available ✅';
                    msg.className = 'text-[9px] ml-2 -mt-3 font-bold h-3 text-green-500 uppercase tracking-widest';
                    icon.className = 'fas fa-check-circle input-icon text-green-500';
                }
            });
        }, 500);
    };

    window.handleLogin = async function() { 
        const u = document.getElementById('login-user').value.trim();
        const p = document.getElementById('login-pass').value.trim();
        const btn = document.getElementById('btn-login');
        if(!u || !p) return alert("Please fill all fields");
        if(p.length < 6) return alert("Password must be at least 6 characters");
        
        setBtnLoading(btn, true);
        try {
            if(!db) db = firebase.database();

            const devId = await getDeviceFingerprint(); 
            const devBanSnap = await db.ref(`banned_devices/${devId}`).once('value');
            if(devBanSnap.exists() && devBanSnap.val() === true) {
                showBanScreen();
                throw new Error("DEVICE_BANNED");
            }

            const vpnCheck = await SecurityEngine.checkVPN();
            if (vpnCheck.isVPN) {
                throw new Error("SECURITY_BLOCK: " + (vpnCheck.reason || "Access denied. Please disable VPN/Proxy."));
            }

            const snap = await db.ref('usernames/' + u).once('value');
            if(!snap.exists()) throw new Error("User not found");
            const uid = snap.val();

            // MULTIPLE ACCOUNT BLOCK: Prevent logging into a different account on this device
            const deviceCheck = await SecurityEngine.validateDeviceSession(uid, devId);
            if (!deviceCheck.allowed) {
                throw new Error("MULTI_ACCOUNT: This device is already linked to another account. You can only use one account per device.");
            }

            const userSnap = await db.ref('users/' + uid).once('value');
            const userData = userSnap.val();
            if(userData.password !== p) throw new Error("Incorrect Password");
            
            if (userData.isBanned) throw new Error("ACCOUNT BANNED");

            const userIp = await Fingerprint.getIp();
            if(userIp !== 'unknown_ip') {
                await db.ref(`ip_logs/${userIp}/${uid}`).set(Date.now());
            }

            performLoginSuccess(uid, userData, null, false);
        } catch(e) {
            if (e.message === "ACCOUNT BANNED" || e.message === "DEVICE_BANNED") {
                showBanScreen();
            } else {
                alert(e.message);
            }
            setBtnLoading(btn, false);
            const quickBtn = document.getElementById('btn-quick-login');
            if(quickBtn) quickBtn.innerHTML = `<span>Quick Login</span><i class="fas fa-sign-in-alt"></i>`;
        }
    };

    window.handleSignup = async function() { 
        const u = document.getElementById('reg-user').value.trim();
        const age = document.getElementById('reg-age').value.trim();
        const e = document.getElementById('reg-email').value.trim();
        const p = document.getElementById('reg-pass').value.trim();
        const refCode = document.getElementById('reg-ref-code').value.trim();
        const terms = document.getElementById('terms-check').checked;
        const btn = document.getElementById('btn-signup');
        
        if(!u || !e || !p || !age) return alert("Fill all fields");
        if(u.length < 3) return alert("Username too short");
        if(parseInt(age) < 18) return alert("Security Warning: You must be at least 18 years old to register on CamCash.");
        if(p.length < 6) return alert("Strong password is required (min 6 chars)");
        if(!terms) return alert("Aapko privacy policy accept karna zaroori hai");

        setBtnLoading(btn, true);
        try {
            if(!db) db = firebase.database();

            const devId = await getDeviceFingerprint();
            const devBanSnap = await db.ref(`banned_devices/${devId}`).once('value');
            if(devBanSnap.exists() && devBanSnap.val() === true) {
                showBanScreen();
                throw new Error("DEVICE_BANNED");
            }

            const vpnCheck = await SecurityEngine.checkVPN();
            if (vpnCheck.isVPN) {
                throw new Error("SECURITY_BLOCK: " + (vpnCheck.reason || "Sign up restricted via VPN/Proxy."));
            }
            
            // STRICT ANTI-FRAUD: 1 Device = 1 Account Only
            const devRegSnap = await db.ref(`device_registrations/${devId}`).once('value');
            if(devRegSnap.exists()) {
                await db.ref(`banned_devices/${devId}`).set(true);
                showBanScreen();
                throw new Error("🚨 ANTI-FRAUD ALERT: Multiple accounts are strictly prohibited. Your device has been permanently BANNED.");
            }

            const userIp = await Fingerprint.getIp();
            if(userIp !== 'unknown_ip') {
                const banSnap = await db.ref(`banned_ips/${userIp}`).once('value');
                if(banSnap.exists()) throw new Error("Network blocked due to suspicious activity.");

                const ipLog = await db.ref(`ip_logs/${userIp}`).once('value');
                if(ipLog.exists() && Object.keys(ipLog.val()).length >= 2) {
                    throw new Error("Multiple accounts registered from this IP. Anti-Fraud block active.");
                }
            }

            const check = await db.ref('usernames/' + u).once('value');
            if(check.exists()) throw new Error("Username already taken");
            const newUid = 'user_' + Date.now() + '_' + Math.floor(Math.random()*1000);
            
            let referredBy = null;
            let signupBonus = 0;
            if(refCode) {
                const refSnap = await db.ref('referral_codes/' + refCode).once('value');
                if(refSnap.exists()) {
                    referredBy = refSnap.val();
                    // Award 20 coins to inviter
                    const inviterRef = db.ref('users/' + referredBy);
                    await inviterRef.transaction(inv => {
                        if(inv) {
                            inv.balance = (inv.balance || 0) + 20;
                            inv.referralCount = (inv.referralCount || 0) + 1;
                            inv.referralIncome = (inv.referralIncome || 0) + 20;
                            if(!inv.transactions) inv.transactions = {};
                            const tid = 'txn_ref_' + Date.now();
                            inv.transactions[tid] = {
                                title: 'Invite Reward (New User)',
                                amt: "20.00",
                                type: 'plus',
                                ts: Date.now(),
                                date: new Date().toLocaleTimeString()
                            };
                        }
                        return inv;
                    });
                    signupBonus = 10; // New user gets 10 coins
                }
            }

            const colors = ["bg-indigo-600", "bg-pink-500", "bg-purple-500", "bg-orange-500", "bg-blue-500", "bg-teal-500"];
            
            // Generate unique 6-character invite code
            let myRefCode = '';
            const possibleChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            for (let i = 0; i < 6; i++) myRefCode += possibleChars.charAt(Math.floor(Math.random() * possibleChars.length));

            const newUser = { 
                name: u, age: parseInt(age), email: e, password: p, color: colors[Math.floor(Math.random()*colors.length)], 
                balance: signupBonus, 
                joined: Date.now(), referredBy: referredBy, usedInviteCode: refCode || null, referralCount: 0, 
                isPrivate: false, notifEnabled: true, bio: '', upiId: '', qrUrl: '',
                snapCount: 0, referralIncome: 0,
                activePlan: 'basic', lastSnapDate: "", dailySnapCount: 0, lastBatchTime: 0, currentBatchCount: 0,
                planActivatedAt: Date.now(), planSnaps: 0, planEarnings: 0,
                deviceId: devId,
                isBanned: false,
                chatDisabled: false,
                earningDisabled: false,
                myReferralCode: myRefCode,
                settings: {
                    notifications: { messages: true, admin_updates: true, photo_approved: true, payment_success: true, likes: true, withdrawals: true, send_sound: true, send_sound_type: 'pop', receive_sound: true, show_chat_activity: false }
                }
            };
            
            await db.ref('users/' + newUid).set(newUser);
            await db.ref('usernames/' + u).set(newUid);
            await db.ref('referral_codes/' + myRefCode).set(newUid);
            await db.ref(`device_registrations/${devId}`).set(newUid);
            
            if(signupBonus > 0) {
                await db.ref('users/' + newUid + '/transactions').push({
                    title: 'Signup Bonus', amt: signupBonus.toFixed(2), type: 'plus', date: new Date().toLocaleTimeString(), ts: Date.now()
                });
            }
            
            if(userIp !== 'unknown_ip') {
                await db.ref(`ip_logs/${userIp}/${newUid}`).set(Date.now());
            }

            performLoginSuccess(newUid, newUser, myRefCode, true);
        } catch(err) {
            if(err.message.includes("DEVICE_BANNED") || err.message.includes("ANTI-FRAUD ALERT")) {
                alert(err.message);
                showBanScreen();
            } else {
                alert(err.message);
            }
            setBtnLoading(btn, false);
        }
    };

    function setBtnLoading(btn, isLoading) { 
        if(isLoading) {
            btn.dataset.original = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            btn.disabled = true; btn.classList.add('opacity-70');
        } else {
            btn.innerHTML = btn.dataset.original; btn.disabled = false; btn.classList.remove('opacity-70');
        }
    }

    function performLoginSuccess(uid, data, refCode = null, isNewUser = false) {
        myId = uid; myName = data.name; myColor = data.color;
        if(data.photoURL) state.photoURL = data.photoURL;
        localStorage.setItem('camcash_uid', myId);
        localStorage.setItem('camcash_name', myName);
        localStorage.setItem('camcash_color', myColor);
        if(data.password) localStorage.setItem('camcash_pass', data.password);
        if(state.photoURL) localStorage.setItem('camcash_photo', state.photoURL);

        initOneSignal(uid); // Defer init after login

        const auth = document.getElementById('auth-screen');
        auth.style.opacity = '0';
        setTimeout(async () => {
            auth.style.display = 'none';
            
            // Ensure assets are pre-downloaded on first signup/login
            await preloadEssentialAssets();
            if (isNewUser) {
                const obScreen = document.getElementById('onboarding-screen');
                obScreen.classList.remove('hidden');
                obScreen.classList.add('flex');
                setTimeout(() => obScreen.classList.remove('translate-x-full'), 50);
            } else {
                document.getElementById('splash').classList.remove('hidden');
                document.getElementById('splash').style.display = 'flex';
                initApp();
            }
            if(refCode) localStorage.setItem('camcash_ref_code', refCode);
            else if(data.myReferralCode) localStorage.setItem('camcash_ref_code', data.myReferralCode);
        }, 500);
    }

    async function initApp() {
        updateLoadingStatus("Connecting to Cloud...");
        try {
            if (!db) { db = firebase.database(); storage = firebase.storage(); }
            userRef = db.ref('users/' + myId);
            initOneSignal(myId);
            
            updateLoadingStatus("Authenticating Secure Identity...");
            const currentDeviceId = await getDeviceFingerprint();
            setupPresence(); 

            updateLoadingStatus("Fetching App Plans...");
            db.ref('admin_settings/plans').on('value', snap => {
                if(snap.exists()) {
                    state.plans = Object.values(snap.val());
                } else {
                    db.ref('admin_settings/plans').set(state.plans);
                }
                renderPlans();
            });

            // MASSIVE 16+ MAGIC VOICES ARRAY
            db.ref('admin_settings/voice_effects').on('value', snap => {
                if(snap.exists() && Object.keys(snap.val()).length > 0) {
                    state.voiceEffects = Object.values(snap.val());
                } else {
                    state.voiceEffects = [
                        { id: 'v1', icon: '😂', title: 'Laugh', url: 'https://www.myinstants.com/media/sounds/laugh.mp3' },
                        { id: 'v2', icon: '😲', title: 'Wow', url: 'https://www.myinstants.com/media/sounds/anime-wow-sound-effect.mp3' },
                        { id: 'v3', icon: '😭', title: 'Cry', url: 'https://www.myinstants.com/media/sounds/cry.mp3' },
                        { id: 'v4', icon: '😈', title: 'Evil', url: 'https://www.myinstants.com/media/sounds/evil-laugh.mp3' },
                        { id: 'v5', icon: '👏', title: 'Clap', url: 'https://www.myinstants.com/media/sounds/applause.mp3' },
                        { id: 'v6', icon: '🤡', title: 'Bruh', url: 'https://www.myinstants.com/media/sounds/bruh.mp3' },
                        { id: 'v7', icon: '💀', title: 'Fail', url: 'https://www.myinstants.com/media/sounds/fail-trombone.mp3' },
                        { id: 'v8', icon: '🎉', title: 'Cheer', url: 'https://www.myinstants.com/media/sounds/kids-cheering.mp3' },
                        { id: 'v9', icon: '💨', title: 'Fart', url: 'https://www.myinstants.com/media/sounds/fart-with-reverb.mp3' },
                        { id: 'v10', icon: '🥊', title: 'Punch', url: 'https://www.myinstants.com/media/sounds/punch.mp3' },
                        { id: 'v11', icon: '🦗', title: 'Cricket', url: 'https://www.myinstants.com/media/sounds/crickets.mp3' },
                        { id: 'v12', icon: '🥁', title: 'Drumroll', url: 'https://www.myinstants.com/media/sounds/drum-roll.mp3' },
                        { id: 'v13', icon: '👀', title: 'Sus', url: 'https://www.myinstants.com/media/sounds/vine-boom.mp3' },
                        { id: 'v14', icon: '🦆', title: 'Quack', url: 'https://www.myinstants.com/media/sounds/quack_5.mp3' },
                        { id: 'v15', icon: '💋', title: 'Kiss', url: 'https://www.myinstants.com/media/sounds/kiss.mp3' },
                        { id: 'v16', icon: '😱', title: 'Dun Dun', url: 'https://www.myinstants.com/media/sounds/dun-dun-dun.mp3' },
                        { id: 'v17', icon: '🥱', title: 'Snore', url: 'https://www.myinstants.com/media/sounds/snoring.mp3' }
                    ];
                }
            });

            db.ref('admin_settings/global_popup').on('value', snap => {
                if(snap.exists()) {
                    const popupData = snap.val();
                    if(popupData) {
                        appConfig.popupAd = popupData;
                    }
                }
            });

            db.ref('admin_settings/app_config').on('value', snap => {
                if(snap.exists()) {
                    const config = snap.val();
                    appConfig = { ...appConfig, ...config }; 
                    
                    if(appConfig.maintenance && appConfig.maintenance.active) {
                        document.getElementById('maintenance-screen').classList.remove('hidden');
                        document.getElementById('maintenance-msg').innerText = appConfig.maintenance.msg || "System Maintenance";
                        const apkBtn = document.getElementById('maintenance-apk-btn');
                        if(appConfig.maintenance.apkLink) {
                            apkBtn.href = appConfig.maintenance.apkLink;
                            apkBtn.classList.remove('hidden');
                        } else {
                            apkBtn.classList.add('hidden');
                        }
                    } else {
                        document.getElementById('maintenance-screen').classList.add('hidden');
                    }
                    
                    const depBtn = document.getElementById('btn-deposit-main');
                    const walletGrid = document.getElementById('wallet-action-container');
                    if (appConfig.modules && appConfig.modules.deposit === false) {
                        if(depBtn) depBtn.style.display = 'none';
                        if(walletGrid) walletGrid.classList.replace('grid-cols-1', 'grid-cols-1');
                    } else {
                        if(depBtn) depBtn.style.display = 'flex';
                        if(walletGrid) walletGrid.classList.replace('grid-cols-1', 'grid-cols-2');
                    }

                    if(appConfig.ads && appConfig.ads.topBanner) {
                        const banner = document.getElementById('top-ad-banner');
                        if(banner) {
                            banner.innerHTML = appConfig.ads.topBannerHtml || "";
                            banner.classList.remove('hidden');
                            const chatsContainer = document.getElementById('chats');
                            if (appConfig.ads.bannerPosition === 'bottom') {
                                chatsContainer.appendChild(banner);
                                banner.classList.add('mt-4');
                                banner.classList.remove('mb-4');
                            } else {
                                chatsContainer.insertBefore(banner, chatsContainer.firstChild);
                                banner.classList.add('mb-4');
                                banner.classList.remove('mt-4');
                            }
                        }
                    } else {
                        const banner = document.getElementById('top-ad-banner');
                        if(banner) banner.classList.add('hidden');
                    }
                    
                    const videoAdContainer = document.getElementById('chatlist-video-ad');
                    const videoPlayer = document.getElementById('chat-video-player');
                    if (appConfig.videoAdUrl && appConfig.videoAdUrl.trim() !== "") {
                        if (videoAdContainer && videoPlayer) {
                            if (videoPlayer.src !== appConfig.videoAdUrl) {
                                videoPlayer.src = appConfig.videoAdUrl;
                            }
                            videoAdContainer.classList.remove('hidden');
                        }
                    } else {
                        if (videoAdContainer) videoAdContainer.classList.add('hidden');
                    }
                    
                    // CHAT BACKGROUND & DYNAMIC BUBBLE STYLES INJECTOR
                    if (appConfig.chatConfig) {
                        let dynStyle = document.getElementById('admin-dynamic-styles');
                         if (!dynStyle) {
                            dynStyle = document.createElement('style');
                            dynStyle.id = 'admin-dynamic-styles';
                            document.head.appendChild(dynStyle);
                        }
                        let cssRules = '';
                        let bgCss = '';
                        if (appConfig.chatConfig.bgUrl && appConfig.chatConfig.bgUrl.trim() !== "") {
                            bgCss += `background-image: url('${appConfig.chatConfig.bgUrl}') !important; background-size: cover !important; background-position: center !important; background-attachment: fixed !important;`;
                        } else if (appConfig.chatConfig.bgColor) {
                            bgCss += `background-color: ${appConfig.chatConfig.bgColor} !important; background-image: none !important;`;
                        }
                        
                        if (bgCss) {
                            cssRules += `.chat-room-redesign { ${bgCss} } `;
                        }
                        
                        if (appConfig.chatConfig.sentBubbleColor) {
                            cssRules += `.sent { background: ${appConfig.chatConfig.sentBubbleColor} !important; } `;
                        }
                        if (appConfig.chatConfig.receivedBubbleColor) {
                            cssRules += `.received { background: ${appConfig.chatConfig.receivedBubbleColor} !important; } `;
                        }
                        if (appConfig.chatConfig.bubbleTextColor) {
                            cssRules += `.chat-bubble .text-content { color: ${appConfig.chatConfig.bubbleTextColor} !important; } `;
                        }
                        if (appConfig.chatConfig.bubbleFontSize) {
                            cssRules += `.chat-bubble .text-content { font-size: ${appConfig.chatConfig.bubbleFontSize} !important; } `;
                        }
                        dynStyle.innerHTML = cssRules;
                    }

                    const wAmt = document.getElementById('withdraw-amt-input');
                    if(wAmt) wAmt.placeholder = `Min ₹${appConfig.minWithdrawal || 300}`;
                    
                    if(appConfig.logoUrl) {
                        const splashImg = document.getElementById('splash-logo-img');
                        const authImg = document.getElementById('auth-logo-img');
                        if(splashImg) { 
                            splashImg.src = appConfig.logoUrl; 
                            splashImg.classList.remove('hidden'); 
                            document.getElementById('splash-logo-icon').classList.add('hidden'); 
                        }
                        if(authImg) {
                            authImg.src = appConfig.logoUrl;
                            authImg.classList.remove('hidden');
                            document.getElementById('auth-logo-icon').classList.add('hidden');
                        }
                    }
                    renderPlans(); 
                } else {
                    db.ref('admin_settings/app_config').set(appConfig);
                }
            });

            db.ref('admin_settings/broadcasts').limitToLast(5).on('child_added', snap => {
                const b = snap.val();
                if(!state.broadcastNotifs) state.broadcastNotifs = [];
                if(!state.broadcastNotifs.find(x => x.ts === b.timestamp)) {
                    state.broadcastNotifs.push({title: b.title, msg: b.message, ts: b.timestamp});
                    renderNotifications(); 
                }
                if(b && b.timestamp > (state.lastBroadcastSeen || Date.now() - 10000)) { 
                    showSystemNotification(b.title || 'Admin Update', b.message || 'New notification from Admin.', 'info');
                    if (state.notifications.admin_updates) {
                        window.sendOneSignalPush(myId, b.title || 'Admin Update', b.message, 'admin_updates');
                    }
                    state.lastBroadcastSeen = Date.now();
                }
            });

            userRef.child('direct_messages').on('child_added', snap => {
                const msg = snap.val();
                if(msg) {
                    if (msg.title === "Profile Pulse 👀") {
                        showSystemNotification(msg.title, msg.message, 'info');
                        if(state.notifications.admin_updates !== false) playReceiveSound();
                    } else {
                        showSystemNotification(msg.title || 'Admin Alert', msg.message, 'info');
                        window.sendOneSignalPush(myId, msg.title || 'Admin Alert', msg.message, 'admin_updates');
                    }
                    snap.ref.remove(); 
                }
            });
            
            const hideAppLoaders = () => {
                document.getElementById('splash').style.display = 'none'; 
                const loader = document.getElementById("appLoader");
                if(loader){ loader.style.opacity = "0"; setTimeout(() => loader.style.display = "none", 300); }
            };

            setTimeout(() => { 
                updateLoadingStatus("Welcome to CamCash!");
                hideAppLoaders();
                showScreen('chats', false); 
                window.checkNewGamesPopup();
                
                db.ref('groups').on('value', snap => { 
                    state.groups = snap.val() ? Object.entries(snap.val()).map(([id, data]) => ({id, ...data})) : [];
                    if(document.getElementById('chats').classList.contains('active')) renderFriends();
                });
                
                setTimeout(() => isAppReadyForNotifs = true, 5000); 
            }, 1200);

            renderPlans(); renderFilterBar(); setupSnapButton(); setupRealtimeListeners(); updateProfileUI();
            setupWithdrawalListener();
            setupDrawListeners(); 
            simulateCleanup();
        } catch (error) {
            console.error("InitApp Error: ", error);
            const loader = document.getElementById("appLoader");
            if(loader){ loader.style.opacity = "0"; setTimeout(() => loader.style.display = "none", 300); }
            document.getElementById('splash').style.display = 'none';
            showScreen('chats', false);
        }
    }

    // Dark mode logic removed

        window.toggleChatSearch = function() {
            const container = document.getElementById('chat-search-container');
            const input = document.getElementById('chat-msg-search-input');
            if(container.classList.contains('hidden')) {
                container.classList.remove('hidden');
                input.focus();
            } else {
                container.classList.add('hidden');
                input.value = '';
                filterChatMessages('');
            }
        };

        window.filterChatMessages = function(query) {
            const bubbles = document.querySelectorAll('.chat-bubble, .snap-message');
            const q = query.toLowerCase().trim();
            bubbles.forEach(b => {
                const text = b.innerText.toLowerCase();
                const wrapper = b.closest('.flex.flex-col');
                if(!q || text.includes(q)) {
                    if(wrapper) wrapper.style.display = 'flex';
                } else {
                    if(wrapper) wrapper.style.display = 'none';
                }
            });
        };

        function setupRealtimeListeners() {
        getDeviceFingerprint().then(currentDeviceId => {
            state.deviceId = currentDeviceId; 
            const playerId = localStorage.getItem("player_id");
            
            // Enforce VPN & Abuse Check during active session
            SecurityEngine.checkVPN().then(res => {
                if (res.isVPN) {
                    alert("Security Lock: " + (res.reason || "Suspicious network detected."));
                    showBanScreen();
                }
            });

            userRef.update({ 
                lastActive: firebase.database.ServerValue.TIMESTAMP,
                deviceId: currentDeviceId,
                oneSignalPlayerId: playerId || ''
            });

            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(pos => {
                    const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    state.myLocation = loc;
                    userRef.update({ location: loc });
                }, err => console.log("Location access denied"), { enableHighAccuracy: false });
            }
        });

        userRef.child('blocked').on('value', snap => {
            state.blockedUsers = snap.val() || {};
            if(document.getElementById('blocked-users-screen').classList.contains('active')) {
                renderBlockedUsers();
            }
            if(document.getElementById('chats').classList.contains('active')) {
                renderFriends();
            }
            if (currentChatId) {
                const inputContainer = document.getElementById('main-chat-input-container');
                const blockedBanner = document.getElementById('blocked-chat-banner');
                if (state.blockedUsers[currentChatId]) {
                    inputContainer.style.display = 'none';
                    blockedBanner.classList.remove('hidden');
                    blockedBanner.classList.add('block');
                } else if (currentChatId !== 'camcash_official') {
                    inputContainer.style.display = 'flex';
                    blockedBanner.classList.add('hidden');
                    blockedBanner.classList.remove('block');
                }
            }
        });

        userRef.on('value', snap => {
            const d = snap.val();
            if(d) {
                if (d.isBanned === true) {
                    state.isBanned = true;
                    showBanScreen();
                    return;
                }

                if(isAppReadyForNotifs) {
                    if(d.balance !== undefined && state.balance !== undefined && d.balance > state.balance) {
                        if(state.notifications.payment_success !== false) {
                            showSystemNotification('Money Credited! 💸', `+₹${(d.balance - state.balance).toFixed(2)} added to your wallet.`, 'success');
                            playReceiveSound();
                        }
                    }
                    if(d.referralCount !== undefined && state.referralCount !== undefined && d.referralCount > state.referralCount) {
                        if(state.notifications.admin_updates !== false) {
                            showSystemNotification('New Referral! 🎉', 'Someone just joined using your code!', 'success');
                            window.sendOneSignalPush(myId, 'New Referral! 🎉', 'Someone just joined using your code!', 'admin_updates');
                            playReceiveSound();
                        }
                    }
                }

                if (!d.myReferralCode) {
                    let newCode = '';
                    const possibleChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                    for (let i = 0; i < 6; i++) newCode += possibleChars.charAt(Math.floor(Math.random() * possibleChars.length));
                    userRef.update({ myReferralCode: newCode });
                    db.ref('referral_codes/' + newCode).set(myId);
                    state.myReferralCode = newCode;
                    localStorage.setItem('camcash_ref_code', newCode);
                } else {
                    state.myReferralCode = d.myReferralCode;
                    localStorage.setItem('camcash_ref_code', d.myReferralCode);
                }

                state.balance = d.balance || 0; 
                state.transactions = d.transactions ? Object.values(d.transactions).reverse() : [];
                state.cloudFiles = d.files ? Object.values(d.files).sort((a,b) => b.ts - a.ts) : [];
                state.isPrivate = d.isPrivate || false;
                state.notifEnabled = d.notifEnabled !== undefined ? d.notifEnabled : true;
                state.bio = d.bio || '';
                state.joinedAt = d.joined || 0;
                state.upiId = d.upiId || '';
                state.qrUrl = d.qrUrl || '';
                
                state.chatDisabled = d.chatDisabled || false;
                state.earningDisabled = d.earningDisabled || false;

                if(d.settings && d.settings.notifications) {
                    state.notifications = { ...state.notifications, ...d.settings.notifications };
                }

                state.referredBy = d.referredBy || null;
                state.totalSnaps = d.snapCount || 0;
                state.referralIncome = d.referralIncome || 0;
                state.referralCount = d.referralCount || 0;
                state.lastBonusClaim = d.lastBonusClaim || null;
                state.activePlan = d.activePlan || 'basic';
                state.lastSnapDate = d.lastSnapDate || "";
                state.dailySnapCount = d.dailySnapCount || 0;
                state.lastBatchTime = d.lastBatchTime || 0;
                state.currentBatchCount = d.currentBatchCount || 0;
                state.planActivatedAt = d.planActivatedAt || Date.now();
                state.planSnaps = d.planSnaps || 0;
                state.planEarnings = d.planEarnings || 0;
                
                document.getElementById('privacy-toggle').checked = state.isPrivate;
                
                document.getElementById('notif-messages-toggle').checked = state.notifications.messages !== false;
                
                const sndSelect = document.getElementById('send-sound-select');
                if(sndSelect) sndSelect.value = state.notifications.send_sound_type || 'pop';
                
                document.getElementById('notif-recv-sound-toggle').checked = state.notifications.receive_sound !== false;
                document.getElementById('notif-admin-toggle').checked = state.notifications.admin_updates !== false;
                document.getElementById('notif-photo-toggle').checked = state.notifications.photo_approved !== false;
                document.getElementById('notif-payment-toggle').checked = state.notifications.payment_success !== false;
                document.getElementById('notif-likes-toggle').checked = state.notifications.likes !== false;
                document.getElementById('notif-withdraw-toggle').checked = state.notifications.withdrawals !== false;
                
                const chatActToggle = document.getElementById('notif-chat-activity-toggle');
                if (chatActToggle) chatActToggle.checked = state.notifications.show_chat_activity !== false;

                const refVal = (d.referralCount || 0);
                document.getElementById('total-referrals-count').innerText = refVal;
                document.getElementById('referral-code-display') ? document.getElementById('referral-code-display').innerText = state.myReferralCode || '...' : null;
                document.getElementById('wallet-user-id').innerText = state.myReferralCode ? `ID: ${state.myReferralCode}` : 'CAM-USER-X';
                document.getElementById('wallet-user-name-display').innerText = d.name || 'User';
                document.getElementById('privacy-status-dot').className = state.isPrivate ? "absolute bottom-1 right-1 bg-yellow-500 w-5 h-5 rounded-full border-2 border-white z-10 shadow-sm" : "absolute bottom-1 right-1 bg-green-500 w-5 h-5 rounded-full border-2 border-white z-10 shadow-sm";

                if(document.getElementById('set-upi-id') && !document.getElementById('set-upi-id').value) {
                    document.getElementById('set-upi-id').value = state.upiId;
                }

                if(d.photoURL) { 
                    state.photoURL = d.photoURL; 
                    localStorage.setItem('camcash_photo', d.photoURL); 
                }

                const navIcon = document.getElementById('nav-profile-icon-container');
                if(navIcon) {
                    const dpSrc = getAvatarUrl(myName, state.photoURL);
                    navIcon.innerHTML = `<img src="${dpSrc}" class="w-full h-full object-cover">`;
                }
                
                updateUI(); 
                updateProfileUI(); 
                renderAnalytics(); 
                renderPlans(); 
                updateHeaderBadge();
                
                // New User / Plan Activation Enforcement
                if (state.activePlan === 'basic' && state.planSnaps === 0 && !localStorage.getItem('prompted_for_plan')) {
                    if (!document.getElementById('onboarding-screen').classList.contains('flex')) {
                        setTimeout(() => {
                            showScreen('plans');
                            alert("Important: Complete your first plan activation to enable your earning dashboard! 💎");
                            localStorage.setItem('prompted_for_plan', 'true');
                        }, 3000);
                    }
                }

                const expiryTag = document.getElementById('plan-expiry-tag');
                if(expiryTag) expiryTag.innerText = EarningEngine.getPlanExpiryStatus();
                updateInviteRewardUI();

                const filterEl = document.getElementById('wallet-graph-filter');
                renderWalletGraph(filterEl ? filterEl.value : 'weekly');
            }
        });

        db.ref('messages/camcash_official').on('value', s => {
            const msgs = s.val();
            let unread = 0;
            let lastMsg = null;
            if(msgs) {
                const msgList = Object.values(msgs).sort((a,b) => a.timestamp - b.timestamp);
                lastMsg = msgList[msgList.length - 1];
                const lastReadTime = localStorage.getItem('camcash_official_read_time') || 0;
                msgList.forEach(m => {
                    if (m.timestamp > lastReadTime) unread++;
                });
            }
            state.lastMessages['camcash_official'] = lastMsg;
            state.unreadCounts['camcash_official'] = unread;
            updateRequestBadge();
            if(document.getElementById('chats').classList.contains('active')) renderFriends();
            
            if(currentChatId === 'camcash_official') {
                currentChatDataRaw = msgs;
                renderMessages(msgs, true);
                setTimeout(() => scrollToBottom(false), 50);
                localStorage.setItem('camcash_official_read_time', Date.now());
            }
        });

        db.ref('messages/global').on('value', s => {
            const msgs = s.val();
            let unread = 0;
            let lastMsg = null;
            if(msgs) {
                const msgList = Object.values(msgs).sort((a,b) => a.timestamp - b.timestamp);
                lastMsg = msgList[msgList.length - 1];
                const lastReadTime = localStorage.getItem('camcash_global_read_time') || 0;
                msgList.forEach(m => {
                    if (m.timestamp > lastReadTime && m.senderId !== myId) unread++;
                });
            }
            state.lastMessages['global'] = lastMsg;
            state.unreadCounts['global'] = unread;
            updateRequestBadge();
            if(document.getElementById('chats').classList.contains('active')) renderFriends();
            
            if(currentChatId === 'global') {
                currentChatDataRaw = msgs;
                renderMessages(msgs, true);
                setTimeout(() => scrollToBottom(false), 50);
                localStorage.setItem('camcash_global_read_time', Date.now());
            }
        });
        
        userRef.child('friends').on('value', snap => { 
            const f = snap.val(); 
            const friendList = f ? Object.values(f) : [];
            state.friends = [...friendList];
            state.friends.forEach(fr => {
               if(fr.id === 'global' || fr.id === 'camcash_official') return;
               
               db.ref(`users/${fr.id}/presence`).on('value', pSnap => {
                   const p = pSnap.val();
                   state.onlineStatuses[fr.id] = (p && p.state === 'online');
                   state.typingStatuses[fr.id] = (p && p.typingTo === myId); 
                   
                   if (p && p.typingTo && p.typingTo !== myId && p.typingTo !== false && p.show_chat_activity) {
                       state.chattingWithOther[fr.id] = true;
                   } else {
                       state.chattingWithOther[fr.id] = false;
                   }

                   if(document.getElementById('chats').classList.contains('active')) renderFriends();
               });

               const chatId = myId < fr.id ? `${myId}_${fr.id}` : `${fr.id}_${myId}`;
               
               db.ref(`messages/${chatId}`).on('value', s => {
                   const msgs = s.val();
                   let unread = 0;
                   let lastMsg = null;
                   
                   if(msgs) {
                       const msgList = Object.values(msgs).sort((a,b) => a.timestamp - b.timestamp);
                       lastMsg = msgList[msgList.length - 1];
                       msgList.forEach(m => {
                           if (m.senderId !== myId && m.status !== 'read' && m.status !== 'viewed') {
                               unread++;
                           }
                       });
                   }
                   
                   const oldUnread = state.unreadCounts[fr.id] || 0;
                   state.lastMessages[fr.id] = lastMsg;
                   state.unreadCounts[fr.id] = unread;
                   updateRequestBadge(); 
                   
                   if(lastMsg && lastMsg.senderId !== myId && (!lastMsg.status || lastMsg.status === 'sent') && lastMsg.type !== 'snap' && lastMsg.type !== 'destruct_image') {
                       const lastKey = Object.keys(msgs).find(key => msgs[key] === lastMsg);
                       if(lastKey) db.ref(`messages/${chatId}/${lastKey}`).update({ status: 'delivered' });
                   }

                   if(lastMsg && lastMsg.senderId !== myId && Date.now() - lastMsg.timestamp < 5000 && (!state.blockedUsers || !state.blockedUsers[fr.id])) {
                       if(unread > oldUnread) { 
                           if(!fr.muted && state.notifications.messages !== false) {
                               if(document.getElementById('chat-room').classList.contains('active-smooth-chat') && currentChatId === fr.id) {
                                   playReceiveSound();
                                   if(lastMsg.text === '❤️') triggerFullScreenEmoji('heart');
                                   if(lastMsg.text === '💸') triggerFullScreenEmoji('cash');
                                   
                                   if(lastMsg.type === 'voice_effect') {
                                       const icon = lastMsg.text.split(' ')[0] || '✨';
                                       showBigMagicEmoji(icon);
                                       playVoiceEffect(lastMsg.mediaUrl, null);
                                   }
                               } else {
                                  showInAppNotif(lastMsg.senderName || fr.name, lastMsg.type === 'snap' ? '📸 New Cam' : (lastMsg.type === 'voice_effect' ? '✨ Magic Voice' : (lastMsg.type === 'poll' ? '📊 New Poll' : (lastMsg.type === 'audio' ? '🎤 Voice Note' : lastMsg.text))), lastMsg.senderId, fr.id);
                                  playReceiveSound();
                               }
                           }
                       }
                   }
                   if(document.getElementById('chats').classList.contains('active')) renderFriends();
               });
            });
        });

        let knownRequests = []; 
        userRef.child('requests').on('value', snap => { 
            const r = snap.val(); 
            const newReqs = r ? Object.entries(r).map(([key, val]) => ({...val, id: key})) : [];
            
            newReqs.forEach(req => {
                if(!knownRequests.includes(req.id) && isAppReadyForNotifs) {
                    showRequestNotif(req.id, req.name, req.photoURL || null);
                    playReceiveSound();
                }
            });
            knownRequests = newReqs.map(x => x.id);

            state.requests = newReqs;
            renderRequests(); updateRequestBadge(); renderNotifications();
        });

        db.ref('users').limitToLast(50).on('value', snap => { 
            const u = snap.val();
            if(u) {
                state.communityUsers = Object.entries(u).map(([uid, data]) => ({ 
                    id: uid, 
                    name: data.name || 'Unknown', 
                    color: data.color || 'bg-gray-400', 
                    photoURL: data.photoURL || null, 
                    isPrivate: data.isPrivate || false,
                    isVerified: data.activePlan && data.activePlan !== 'basic', 
                    location: data.location || null,
                    hasRequestedMe: data.requests && data.requests[myId] ? true : false
                })).filter(u => u.id !== myId);
                
                if(document.getElementById('chats').classList.contains('active')) {
                    renderFriends();
                }
                renderCommunityList(); 
                if(document.getElementById('blocked-users-screen').classList.contains('active')) {
                    renderBlockedUsers();
                }
            }
        });
    }

    function renderRequests() {
        const reqSection = document.getElementById('requests-section');
        if (reqSection) reqSection.style.display = 'none';
        renderNotifications();
    }

    function renderCommunityList(filteredUsers = null, filteredGroups = null) {
        const list = document.getElementById('community-list');
        const header = document.getElementById('search-header-text');
        let users = filteredUsers ? [...filteredUsers] : [...state.communityUsers];
        let groups = filteredGroups || [];

        users = users.filter(u => !state.blockedUsers[u.id]);

        if(!filteredUsers) {
            users = users.filter(u => !state.friends.some(f => f.id === u.id) && u.id !== myId);
            const getHash = (str) => { let h = 0; for(let i=0;i<str.length;i++) h = Math.imul(31, h) + str.charCodeAt(i) | 0; return h; };
            const todayHash = getHash(new Date().toISOString().split('T')[0]);
            users.sort((a,b) => (getHash(a.id) ^ todayHash) - (getHash(b.id) ^ todayHash));
            users = users.slice(0, 5);
        } else {
            users = users.filter(u => u.id !== myId);
        }

        if(header) header.innerText = filteredUsers ? "Search Results" : "Discover Users";

        let html = '';

        if (groups.length > 0) {
            html += `<p class="text-[8px] font-black text-purple-500 uppercase tracking-widest mb-2 ml-1">Public Squads</p>`;
            html += groups.map(g => `
                <div class="flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 rounded-[1.2rem] transition duration-200 border border-purple-100 cursor-pointer shadow-sm mb-2" onclick="openChatRoom('${g.id}', '${g.name}')">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full overflow-hidden border border-white flex items-center justify-center bg-white">
                            <img src="${g.picUrl}" class="w-full h-full object-cover">
                        </div>
                        <div>
                            <p class="font-black text-[13px] text-purple-900">${g.name}</p>
                            <p class="text-[9px] text-purple-400 font-bold uppercase tracking-tight">${Object.keys(g.members || {}).length} Members • squad</p>
                        </div>
                    </div>
                    <button class="px-4 py-2 bg-purple-500 text-white rounded-full text-[10px] font-black">View</button>
                </div>
            `).join('');
            html += `<div class="h-4"></div>`;
        }

        if(users.length === 0 && groups.length === 0) {
            list.innerHTML = '<div class="text-center py-10 text-gray-400 text-xs italic">No results found</div>';
            return;
        }

        html += users.map(u => {
            const isFriend = state.friends.some(f => f.id === u.id);
            const isRequested = u.hasRequestedMe; 
            
            let btnHtml = '';
            if(isFriend) {
                btnHtml = `<button class="px-5 py-2 bg-green-50 text-green-600 rounded-full text-[10px] font-black border border-green-100" disabled>Added</button>`;
            } else if (isRequested) {
                btnHtml = `<button class="px-5 py-2 bg-blue-50 text-blue-400 rounded-full text-[10px] font-black border border-blue-100" disabled>Requested</button>`;
            } else {
                btnHtml = `<button id="btn-add-${u.id}" class="px-5 py-2 bg-gray-100 text-gray-800 rounded-full text-[10px] font-black active:scale-95 transition hover:bg-gray-200 border border-gray-200" onclick="event.stopPropagation(); sendFriendRequest('${u.id}')">Add</button>`;
            }

            const dpSrc = getAvatarUrl(u.name, u.photoURL);
            let distHtml = '';
            if (state.myLocation && u.location) {
                const d = getDistance(state.myLocation.lat, state.myLocation.lng, u.location.lat, u.location.lng);
                distHtml = `<span class="text-[8px] font-black text-blue-500 uppercase ml-1"><i class="fas fa-location-dot"></i> ${d} km away</span>`;
            }

            return `
            <div class="flex items-center justify-between p-3 bg-white hover:bg-gray-50 rounded-[1.2rem] transition duration-200 border border-gray-100 cursor-pointer shadow-sm" onclick="openFullProfile('${u.id}')">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full overflow-hidden border border-gray-100 flex items-center justify-center relative bg-gray-100 ${state.onlineStatuses[u.id] ? 'ring-2 ring-green-500 ring-offset-1' : ''}">
                        <img src="${dpSrc}" class="w-full h-full object-cover">
                        ${state.onlineStatuses[u.id] ? `<div class="online-dot"></div>` : ''}
                    </div>
                    <div>
                        <div class="flex items-center">
                            <p class="font-black text-[13px] text-gray-800">${u.name}</p>
                            ${u.isVerified ? '<i class="fas fa-check-circle verified-badge ml-1 text-[10px]"></i>' : ''}
                            ${distHtml}
                        </div>
                        <p class="text-[9px] text-gray-400 font-bold uppercase tracking-tight mt-0.5">@${u.id.split('_')[1]}</p>
                    </div>
                </div>
                ${btnHtml}
            </div>
        `;
        }).join('');
    }

    let searchDebounce = null;
    window.handleSearch = function(query) {
        const clearBtn = document.getElementById('search-clear-btn');
        if(query.trim()) clearBtn.classList.remove('hidden');
        else clearBtn.classList.add('hidden');

        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(async () => {
            if(!query.trim()) {
                renderCommunityList();
                return;
            }
            const q = query.toLowerCase();
            const filteredUsers = state.communityUsers.filter(u => 
                u.name.toLowerCase().includes(q) || 
                u.id.toLowerCase().includes(q)
            );
            const filteredGroups = (state.groups || []).filter(g => 
                g.name.toLowerCase().includes(q) || 
                g.id.toLowerCase().includes(q)
            );
            
            renderCommunityList(filteredUsers, filteredGroups);
        }, 300);
    };

    window.clearSearch = function() {
        const input = document.getElementById('search-input');
        input.value = '';
        handleSearch('');
        input.focus();
    };

    // PROFILE PULSE TRACKING
    window.openFullProfile = function(userId) {
        if(!userId || userId === 'camcash_official') return;
        closeContextMenu(); 
        
        if(userId !== myId && userId !== 'global') {
            db.ref(`users/${userId}/secret_views`).push({
                viewerId: myId,
                viewerName: myName,
                ts: firebase.database.ServerValue.TIMESTAMP
            });
            window.sendOneSignalPush(userId, "Profile Checked 👀", "Someone secretly viewed your profile just now.", "admin_updates");
            db.ref(`users/${userId}/direct_messages`).push({
                title: "Profile Pulse 👀",
                message: "Someone secretly viewed your profile just now."
            });
        }

        db.ref('users/' + userId).once('value').then(snap => {
            const data = snap.val();
            if(!data) {
                alert("User profile not found.");
                return;
            }
            
            document.getElementById('fp-name').innerText = data.name;
            document.getElementById('fp-id').innerText = '@' + userId.split('_')[1];
            document.getElementById('fp-friends-count').innerText = data.friends ? Object.keys(data.friends).length : 0;
            document.getElementById('fp-snaps-count').innerText = data.snapCount || 0;
            
            const dpContainer = document.getElementById('fp-dp');
            const dpSrc = getAvatarUrl(data.name, data.photoURL);
            dpContainer.innerHTML = `<img src="${dpSrc}" class="w-full h-full object-cover cursor-pointer bg-gray-100" onclick="viewFullDP('${data.photoURL || ''}', '${data.name}', '${data.color}', '${userId}')">`;

            const bioContainer = document.getElementById('fp-bio');
            let bioText = data.bio || "Hi there! I'm using CamCash. 🚀";
            bioText = bioText.replace(/(https?:\/\/[^\s]+)/g, "<a href='$1' target='_blank' class='text-blue-500 underline break-all'>$1</a>");
            bioContainer.innerHTML = bioText;

            const actionsContainer = document.getElementById('fp-actions');
            const isFriend = state.friends.some(f => f.id === userId);
            
            if (userId === myId) {
                actionsContainer.innerHTML = `<button class="w-full py-3.5 bg-gray-900 text-white rounded-xl font-black text-xs uppercase tracking-widest active:scale-95 transition" onclick="closeFullProfile(); showScreen('profile'); toggleEditProfile();">Edit My Profile</button>`;
            } else if (isFriend) {
                actionsContainer.innerHTML = `
                    <button class="flex-1 py-3.5 bg-gradient-to-r from-[var(--theme-dark-blue)] to-[#0077ff] text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md active:scale-95" onclick="closeFullProfile(); openChatRoom('${userId}', '${data.name}')"><i class="fas fa-comment"></i> Chat</button>
                    <button class="flex-1 py-3.5 bg-green-50 border border-green-100 text-green-600 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2"><i class="fas fa-user-check"></i> Added</button>
                `;
            } else if (state.blockedUsers && state.blockedUsers[userId]) {
                actionsContainer.innerHTML = `
                    <button class="w-full py-3.5 bg-gray-200 text-gray-700 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2" onclick="unblockUser('${userId}')"><i class="fas fa-unlock"></i> Unblock User</button>
                `;
            } else {
                actionsContainer.innerHTML = `
                    <button class="flex-1 py-3.5 bg-gradient-to-r from-[var(--theme-dark-blue)] to-[#0077ff] text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md active:scale-95 transition" onclick="sendFriendRequestFromProfile('${userId}')"><i class="fas fa-user-plus"></i> Add</button>
                    <button class="flex-1 py-3.5 bg-red-50 border border-red-100 text-red-500 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition" onclick="blockUserFromProfile('${userId}')"><i class="fas fa-ban"></i> Block</button>
                `;
            }

            document.getElementById('full-profile-modal').classList.remove('hidden');
            document.getElementById('full-profile-modal').classList.add('flex');
        });
    };

    window.blockUserFromProfile = async function(userId) {
        if(confirm("Block this user? You won't receive their messages and they will be removed from your chat list.")) {
            await userRef.child(`blocked/${userId}`).set(true);
            if (currentChatId === userId) {
                closeChatRoom();
            }
            closeFullProfile();
            alert("User blocked successfully.");
        }
    };

    window.closeFullProfile = function() {
        document.getElementById('full-profile-modal').classList.add('hidden');
        document.getElementById('full-profile-modal').classList.remove('flex');
    };

    // SECRET STATS (3 TAPS)
    let profileTapCount = 0;
    let profileTapTimer;
    window.handleSecretProfileTap = function() {
        profileTapCount++;
        clearTimeout(profileTapTimer);
        profileTapTimer = setTimeout(() => { profileTapCount = 0; }, 1000);
        
        if(profileTapCount >= 3) {
            profileTapCount = 0;
            openSecretStats();
        }
    };

    window.openSecretStats = function() {
        const modal = document.getElementById('secret-stats-modal');
        const list = document.getElementById('secret-stats-list');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        list.innerHTML = '<div class="text-center py-4"><i class="fas fa-spinner fa-spin text-purple-500 text-2xl"></i></div>';
        
        db.ref(`users/${myId}/secret_views`).orderByChild('ts').limitToLast(20).once('value').then(snap => {
            if(!snap.exists()) {
                list.innerHTML = '<div class="text-center text-gray-500 font-bold py-4">No secret views yet. Share your profile more!</div>';
                return;
            }
            const views = Object.values(snap.val()).reverse();
            list.innerHTML = views.map(v => `
                <div class="bg-gray-800 p-3 rounded-xl flex justify-between items-center border border-gray-700">
                    <div>
                        <p class="text-sm font-black text-white">${v.viewerName}</p>
                        <p class="text-[10px] text-gray-400">${formatDate(v.ts)} ${formatTime(v.ts)}</p>
                    </div>
                    <i class="fas fa-eye text-purple-500"></i>
                </div>
            `).join('');
        });
    };
    
    window.closeSecretStats = function() {
        document.getElementById('secret-stats-modal').classList.add('hidden');
        document.getElementById('secret-stats-modal').classList.remove('flex');
    };

    window.sendFriendRequestFromProfile = function(targetId) {
        sendFriendRequest(targetId);
        const actions = document.getElementById('fp-actions');
        if(actions) {
            actions.innerHTML = '<button class="w-full py-3.5 bg-blue-50 border border-blue-100 text-blue-500 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2" disabled><i class="fas fa-clock"></i> Requested</button>';
        }
    };

    function updateInviteRewardUI() {
        const plan = (state.plans && state.plans.length > 0) ? (state.plans.find(p => p.id === state.activePlan) || state.plans[0]) : { name: 'Basic', refCap: 200, earn: 1.5, maxCap: 500 };
        const maxLimit = plan.refCap || 0;
        const currentIncome = state.referralIncome || 0;
        const potential = Math.max(0, maxLimit - currentIncome);
        const progressPercent = Math.min(100, (currentIncome / maxLimit) * 100);

        const dashTotal = document.getElementById('ref-dash-total');
        const dashCount = document.getElementById('ref-dash-count');
        const dashPending = document.getElementById('ref-dash-pending');
        const dashLimit = document.getElementById('ref-dash-limit');

        if(dashTotal) dashTotal.innerText = currentIncome.toFixed(2);
        if(dashCount) dashCount.innerText = state.referralCount || 0;
        if(dashPending) dashPending.innerText = (state.balance * 0.05).toFixed(2); 
        if(dashLimit) dashLimit.innerText = maxLimit.toFixed(2);

        const invitePlan = document.getElementById('invite-active-plan');
        if(invitePlan) invitePlan.innerText = plan.name.toUpperCase();

        const inviteCurrent = document.getElementById('invite-current-val');
        if(inviteCurrent) inviteCurrent.innerText = currentIncome.toFixed(2);

        const inviteLimit = document.getElementById('invite-limit-val');
        if(inviteLimit) inviteLimit.innerText = maxLimit;

        const inviteRevenue = document.getElementById('invite-total-revenue');
        if(inviteRevenue) inviteRevenue.innerText = currentIncome.toFixed(2);

        const invitePotential = document.getElementById('invite-potential-val');
        if(invitePotential) invitePotential.innerText = potential.toFixed(2);

        const rewardBar = document.getElementById('reward-progress-fill');
        if(rewardBar) rewardBar.style.width = progressPercent + '%';

        const historyList = document.getElementById('referral-history-list');
        if(historyList) {
            const refTxns = state.transactions.filter(t => t.title.toLowerCase().includes('referral'));
            if(refTxns.length === 0) {
                historyList.innerHTML = '<p class="text-center text-[10px] text-gray-400 italic bg-gray-50 py-4 rounded-xl border border-gray-100">No referral commissions recorded yet.</p>';
            } else {
                historyList.innerHTML = refTxns.map(t => `
                    <div class="flex items-center justify-between p-3 border border-gray-100 bg-gray-50 rounded-xl">
                        <div>
                            <p class="text-xs font-black text-gray-800">${t.title}</p>
                            <p class="text-[8px] text-gray-400 uppercase tracking-widest font-bold">${t.date}</p>
                        </div>
                        <p class="text-xs font-black text-green-600 font-mono">+₹${t.amt}</p>
                    </div>
                `).join('');
            }
        }
    }

    window.copyReferralCode = function() { 
        const codeDisp = document.getElementById('referral-code-display');
        if (!codeDisp) return;
        const code = codeDisp.innerText;
        navigator.clipboard.writeText(code).then(() => { alert('Referral code copied to clipboard! 📋'); });
    };

    function showInAppNotif(senderName, text, senderId, chatId) { 
        const existing = document.getElementById('in-app-notif');
        if(existing) existing.remove();
        const notif = document.createElement('div');
        notif.id = 'in-app-notif';
        notif.className = "fixed top-4 left-4 right-4 z-[5000] bg-white/95 backdrop-blur-md p-3.5 rounded-[1.5rem] shadow-2xl flex items-center gap-3.5 animate-[fadeIn_0.3s] border border-blue-100 cursor-pointer pointer-events-auto transition-all active:scale-95";
        
        const commUser = state.communityUsers.find(u => u.id === senderId);
        const friend = state.friends.find(f => f.id === senderId);
        let photoURL = null;
        if (commUser && commUser.photoURL) photoURL = commUser.photoURL;
        else if (friend && friend.photoURL) photoURL = friend.photoURL;

        const dpSrc = getAvatarUrl(senderName, photoURL);
        const dpHtml = `<div class="w-11 h-11 rounded-full overflow-hidden shadow-inner border border-gray-100 bg-gray-50 flex-shrink-0"><img src="${dpSrc}" class="w-full h-full object-cover"></div>`;

        notif.innerHTML = `
            ${dpHtml}
            <div class="flex-1 overflow-hidden">
                <p class="text-[13px] font-black text-gray-800 tracking-tight">${senderName}</p>
                <p class="text-[11px] text-gray-500 truncate font-bold opacity-80 mt-0.5">${text}</p>
            </div>
            <div class="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0"><i class="fas fa-chevron-right text-blue-500 text-[10px]"></i></div>
        `;
        notif.onclick = () => { 
            notif.remove(); 
            const targetId = chatId || senderId;
            const targetName = (state.friends.find(f => f.id === targetId) || {name: senderName}).name;
            openChatRoom(targetId, targetName); 
        };
        // User requested: No custom notifications while using the app
        // document.body.appendChild(notif);
        // setTimeout(() => { if(notif) { notif.style.opacity = '0'; setTimeout(() => notif.remove(), 300); } }, 4000);
    }

    function updateHeaderBadge() { 
        const badge = document.getElementById('header-premium-badge');
        const nameSpan = document.getElementById('badge-plan-name');
        if(state.activePlan && state.activePlan !== 'basic') {
            if(badge) badge.classList.remove('hidden');
            const p = state.plans.find(x => x.id === state.activePlan);
            if(nameSpan) nameSpan.innerText = p ? p.name.toUpperCase() : 'PLAN';
        } else {
            badge.classList.add('hidden');
        }
    }

    window.showPlanDetails = function() {
        const p = state.plans.find(x => x.id === state.activePlan);
        if(!p) return;
        const activated = new Date(state.planActivatedAt);
        const diff = Math.floor((Date.now() - activated.getTime()) / (1000*60*60*24));
        
        document.getElementById('det-plan-name').innerText = p.name;
        document.getElementById('det-days').innerText = diff + " Days Active";
        document.getElementById('det-snaps-daily').innerText = `${state.dailySnapCount} / ${p.limit}`;
        document.getElementById('det-earn').innerText = state.planEarnings.toFixed(2);
        document.getElementById('det-cap').innerText = "₹" + p.maxCap;
        document.getElementById('plan-details-modal').style.display = 'flex';
    };

    let dpCropperInstance = null;
    
    window.checkUsernameEdit = function(val) { 
        const msg = document.getElementById('edit-user-msg');
        const icon = document.getElementById('edit-check-icon');
        clearTimeout(checkTimeout);
        if(val.length < 3 || val === myName) {
            msg.innerText = ''; icon.className = 'fas fa-check-circle absolute right-4 top-1/2 -translate-y-1/2 text-gray-200';
            return;
        }
        msg.innerText = 'Checking...';
        checkTimeout = setTimeout(() => {
            db.ref('usernames/' + val).once('value').then(snap => {
                if(snap.exists()) {
                    msg.innerText = 'Taken'; msg.className = 'text-[9px] ml-2 mt-1 h-3 font-bold uppercase text-red-500';
                    icon.className = 'fas fa-times-circle absolute right-4 top-1/2 -translate-y-1/2 text-red-500';
                } else {
                    msg.innerText = 'Available'; msg.className = 'text-[9px] ml-2 mt-1 h-3 font-bold uppercase text-green-500';
                    icon.className = 'fas fa-check-circle absolute right-4 top-1/2 -translate-y-1/2 text-green-500';
                }
            });
        }, 500);
    };

    window.deleteProfilePic = async function() {
        if(!confirm("Remove profile picture?")) return;
        showProcessing('REMOVING...');
        try {
            await userRef.update({ photoURL: null });
            state.photoURL = null;
            localStorage.removeItem('camcash_photo');
            updateProfileUI();
            const preview = document.getElementById('edit-dp-preview');
            if(preview) preview.src = getAvatarUrl(myName, null);
            alert("Profile picture removed!");
        } catch(e) { alert(e.message); } finally { hideProcessing(); }
    };

    window.selectDiceBearAvatar = async function() {
        showProcessing('GENERATING...');
        try {
            const seed = Math.random().toString(36).substring(7);
            const url = `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffdfbf,ffd5dc`;
            await userRef.update({ photoURL: url });
            state.photoURL = url;
            localStorage.setItem('camcash_photo', url);
            updateProfileUI();
            const preview = document.getElementById('edit-dp-preview');
            if(preview) preview.src = url;
            alert("Random avatar applied!");
        } catch(e) { alert(e.message); } finally { hideProcessing(); }
    };

    window.handleProfileUpload = function(input) {
        if (typeof Cropper === 'undefined') {
            alert("Cropping engine is still loading. Please try again in a moment.");
            return;
        }
        const file = input.files[0]; 
        if(!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = document.getElementById('dp-crop-img');
            img.src = e.target.result;
            
            document.getElementById('dp-crop-modal').classList.remove('hidden');
            document.getElementById('dp-crop-modal').classList.add('flex');
            
            if (dpCropperInstance) {
                dpCropperInstance.destroy();
            }

            dpCropperInstance = new Cropper(img, {
                aspectRatio: 1, 
                viewMode: 1,
                dragMode: 'move',
                autoCropArea: 0.9,
                restore: false,
                guides: true,
                center: true,
                highlight: false,
                cropBoxMovable: true,
                cropBoxResizable: true,
                toggleDragModeOnDblclick: false,
                zoomable: true, 
                zoomOnTouch: true, 
                rotatable: true,
                scalable: true
            });
        };
        reader.readAsDataURL(file);
        input.value = ''; 
    };

    window.closeDpCrop = function() {
        document.getElementById('dp-crop-modal').classList.add('hidden');
        document.getElementById('dp-crop-modal').classList.remove('flex');
        if (dpCropperInstance) {
            dpCropperInstance.destroy();
            dpCropperInstance = null;
        }
    };

    window.applyDpCrop = async function() {
        if (!dpCropperInstance) return;
        
        showProcessing('UPLOADING AVATAR...');
        
        dpCropperInstance.getCroppedCanvas({
            width: 400,
            height: 400
        }).toBlob(async (blob) => {
            closeDpCrop();
            try {
                const url = await uploadToCloudinary(blob, 'image');
                await userRef.update({ photoURL: url });
                state.photoURL = url; 
                localStorage.setItem('camcash_photo', url);
                updateProfileUI(); 
                hideProcessing(); 
                showEarningToast(0, 'profile_updated');
            } catch(e) {
                hideProcessing();
                alert('Upload failed: ' + e.message);
            }
        }, 'image/jpeg', 0.85);
    };

    function renderAnalytics() {
        const statSnaps = document.getElementById('stat-total-snaps');
        const statSnapsAna = document.getElementById('ana-stat-total-snaps');
        const statRefAna = document.getElementById('ana-stat-ref');
        const statSnapAna = document.getElementById('ana-stat-snap');
        const growthAna = document.getElementById('ana-weekly-growth-2');

        // Real-time Global Simulation
        const liveEl = document.getElementById('ana-live-users');
        if(liveEl) {
            const baseUsers = Math.floor(Math.random() * 45) + 120;
            liveEl.innerText = baseUsers + (Math.sin(Date.now() / 1000) * 10).toFixed(0);
        }

        if(statSnaps) statSnaps.innerText = state.totalSnaps;
        if(statSnapsAna) statSnapsAna.innerText = state.totalSnaps;
        if(statRefAna) statRefAna.innerText = state.referralIncome.toFixed(2);

        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        let todaysEarnings = 0;

        state.transactions.forEach(t => {
            if(t.type === 'plus' && t.title.includes('Cam Reward')) {
                const tTime = t.ts || now; 
                if((now - tTime) <= oneDayMs) {
                    todaysEarnings += parseFloat(t.amt || 0);
                }
            }
        });

        if(statSnapAna) statSnapAna.innerText = todaysEarnings.toFixed(2);
        
        const growthValue = (state.totalSnaps > 0) ? ((state.totalSnaps / 10) * 100).toFixed(0) : 0;
        if(growthAna) growthAna.innerText = `+${growthValue}%`;
        
        const walletDaily = document.getElementById('wallet-stat-daily');
        if(walletDaily) walletDaily.innerText = todaysEarnings.toFixed(2); 
        const walletRef = document.getElementById('wallet-stat-ref');
        if(walletRef) walletRef.innerText = state.referralIncome.toFixed(2);
    }

    function updateRequestBadge() { 
        const badge = document.getElementById('nav-chat-badge'); 
        const bellBadge = document.getElementById('bell-badge');
        const chatlistReqBadge = document.getElementById('chatlist-req-badge');
        
        let hasUnread = false;
        for (const friendId in state.unreadCounts) {
            if (state.unreadCounts[friendId] > 0 && (!state.blockedUsers || !state.blockedUsers[friendId])) {
                hasUnread = true;
                break;
            }
        }

        if(state.requests.length > 0 || hasUnread) { 
            badge.classList.remove('hidden'); 
        } else { 
            badge.classList.add('hidden'); 
        }

        if (state.requests.length > 0) {
            bellBadge.classList.remove('hidden'); 
            bellBadge.innerText = state.requests.length; 
            if(chatlistReqBadge) {
                chatlistReqBadge.classList.remove('hidden');
                chatlistReqBadge.innerText = state.requests.length;
            }
        } else {
            bellBadge.classList.add('hidden');
            if(chatlistReqBadge) chatlistReqBadge.classList.add('hidden');
        }
    }

    window.showScreen = function(screenId, pushToHistory = true) {
        if (!navigator.onLine) {
            updateNetworkStatus();
            return;
        }

        if (state.isBanned) {
            showBanScreen();
            return;
        }

        if (appConfig.popupAd && appConfig.popupAd.active) {
            if (appConfig.popupAd.targetScreen === 'all' || appConfig.popupAd.targetScreen === screenId) {
                if (!sessionStorage.getItem('popupAdShown_' + screenId)) {
                    const modal = document.getElementById('popup-ad-modal');
                    const content = document.getElementById('popup-ad-content');
                    if (modal && content) {
                        content.innerHTML = appConfig.popupAd.html || "";
                        modal.classList.remove('hidden');
                        modal.classList.add('flex');
                        sessionStorage.setItem('popupAdShown_' + screenId, 'true');
                    }
                }
            }
        }

        if(document.getElementById('chat-room') && !document.getElementById('chat-room').classList.contains('hidden')) {
            closeChatRoom();
        }

        document.querySelectorAll('.screen').forEach(s => {
            s.classList.remove('active');
        });
        
        document.getElementById(screenId).classList.add('active');
        document.querySelectorAll('.nav-item').forEach(item => item.className = item.className.replace('text-[var(--theme-dark-blue)]', 'text-gray-400'));
        
        document.getElementById('search-modal').classList.add('hidden');

        const settingsHeader = document.getElementById('settings-header');
        const mainHeader = document.getElementById('mainHeader');
        
        const settingScreens = ['app-settings', 'blocked-users-screen', 'notifications-screen', 'analytics-screen', 'change-password-screen', 'invite-reward-screen', 'report-screen', 'v1-2-features-screen'];

        if(screenId === 'chats') {
            if(mainHeader) mainHeader.style.display = 'none';
            if(settingsHeader) settingsHeader.style.display = 'none';
            renderFriends();
        } else if(settingScreens.includes(screenId)) {
            if(mainHeader) mainHeader.style.display = 'none';
            if(settingsHeader) settingsHeader.style.display = 'flex';
            let rawTitle = screenId.replace('-screen', '').replace('app-', '').toUpperCase().replace('-', ' ');
            if(screenId === 'v1-2-features-screen') rawTitle = "WHAT'S NEW V1.1.2";
            document.getElementById('settings-title').innerText = rawTitle;
            document.getElementById('settings-back-btn').onclick = () => {
               if(screenId === 'app-settings' || screenId === 'analytics-screen' || screenId === 'notifications-screen' || screenId === 'invite-reward-screen' || screenId === 'v1-2-features-screen') showScreen('profile');
               else if(screenId === 'change-password-screen' || screenId === 'report-screen' || screenId === 'blocked-users-screen') showScreen('app-settings');
            };
            if (screenId === 'blocked-users-screen') renderBlockedUsers();
        } else {
            if(mainHeader) {
                mainHeader.style.display = 'flex';
                mainHeader.style.opacity = '1';
                mainHeader.style.pointerEvents = 'auto';
            }
            if(settingsHeader) settingsHeader.style.display = 'none';
        }

        const snapContainer = document.querySelector('.snap-btn-container');

        if(screenId !== 'camera') {
            const btn = document.querySelector(`button[onclick*="showScreen('${screenId}')"]`);
            if(btn) btn.className = btn.className.replace('text-gray-400', 'text-[var(--theme-dark-blue)]');
            if(snapContainer) {
                snapContainer.style.bottom = '-200px';
                snapContainer.style.pointerEvents = 'none';
            }
            stopCameraResources();
        } else {
            if(snapContainer) {
                snapContainer.style.bottom = '80px';
                snapContainer.style.pointerEvents = 'auto';
            }
            initCamera(); 
        }
        
        const navEl = document.getElementById('bottom-nav');
        if(navEl) navEl.style.display = 'flex';

        if(pushToHistory) {
            history.pushState({screen: screenId}, null, `#${screenId}`);
        }

        PerformanceEngine.onScreenChange(screenId);
    };

    async function initCamera() {
        const loadingIndicator = document.getElementById('cam-loading-indicator');
        if(loadingIndicator) {
            loadingIndicator.style.opacity = '1';
            loadingIndicator.style.pointerEvents = 'auto';
        }

        if (streamRef) {
            streamRef.getTracks().forEach(track => track.stop());
        }
        try {
            const constraints = {
                video: { 
                    facingMode: currentFacingMode,
                    width: { ideal: 1280 }, 
                    height: { ideal: 720 }
                },
                audio: false 
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamRef = stream; 
            const video = document.getElementById('video-preview'); 
            video.srcObject = stream; 
            video.muted = true;
            
            video.onloadeddata = () => {
                if(loadingIndicator) {
                    loadingIndicator.style.opacity = '0';
                    setTimeout(() => loadingIndicator.style.pointerEvents = 'none', 300);
                }
            };
            setTimeout(() => {
                if(loadingIndicator && loadingIndicator.style.opacity !== '0') {
                    loadingIndicator.style.opacity = '0';
                    setTimeout(() => loadingIndicator.style.pointerEvents = 'none', 300);
                }
            }, 4000);
            
            await video.play().catch(e => console.log("Video Playback Issue:", e));
        } catch (err) {
            console.log("Ideal Camera access denied or unavailable: ", err);
            try {
               const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: currentFacingMode } });
               streamRef = fallbackStream;
               const video = document.getElementById('video-preview');
               video.srcObject = fallbackStream;
               video.muted = true;
               
               video.onloadeddata = () => {
                    if(loadingIndicator) {
                        loadingIndicator.style.opacity = '0';
                        setTimeout(() => loadingIndicator.style.pointerEvents = 'none', 300);
                    }
               };
               
               await video.play();
            } catch(e) {
               console.error("Camera completely failed to initialize.");
               if(loadingIndicator) loadingIndicator.innerHTML = '<p class="text-white font-bold text-xs uppercase">Camera Access Denied</p>';
            }
        }
    }

    window.switchCamera = function() { 
        currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
        initCamera();
    };

    function setMode(mode) { currentMode = mode; }
    
    function setupSnapButton() { 
        const btn = document.getElementById('mainSnapBtn');
        if(!btn) return;
        btn.addEventListener('click', () => { 
            if (appConfig.cameraEnabled === false) {
                alert("Temporary disabled by admin");
                return;
            }
            
            if(currentMode === 'photo') handlePhotoSnap(); 
            else { if(isRecording) stopRecording(); else startRecording(); } 
        });
    }
    
    function handlePhotoSnap() {
        if(isAIEnabled) {
            showProcessing('ANALYZING...');
            setTimeout(() => {
                hideProcessing(); captureImage(true);
            }, 1500);
        }
        else captureImage(false);
    }

    function startRecording() { 
        if(!streamRef) return;
        isRecording = true; recordedChunks = [];
        document.getElementById('mainSnapBtn').classList.add('recording');
        try { mediaRecorder = new MediaRecorder(streamRef, { mimeType: 'video/webm' }); } 
        catch (e) { mediaRecorder = new MediaRecorder(streamRef); }
        mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
        mediaRecorder.onstop = () => { openEditor(new Blob(recordedChunks, { type: 'video/webm' }), 'video'); };
        mediaRecorder.start();
    }

    function stopRecording() { 
        isRecording = false; document.getElementById('mainSnapBtn').classList.remove('recording'); if(mediaRecorder) mediaRecorder.stop(); 
    }

    async function captureImage(withAI) { 
        const video = document.getElementById('video-preview'); 
        const canvas = document.getElementById('capture-canvas');
        if(!video.videoWidth || video.readyState < 2) return alert("Camera is still initializing, please wait...");
        
        canvas.width = video.videoWidth; 
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');

        if(currentFacingMode === 'user') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        try {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            let darkPixels = 0;
            const totalSampledPixels = Math.floor((canvas.width * canvas.height) / 16); 

            for (let i = 0; i < data.length; i += 64) { 
                const r = data[i];
                const g = data[i+1];
                const b = data[i+2];
                const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                if (luma < 15) { 
                    darkPixels++;
                }
            }

            const darkPercentage = (darkPixels / totalSampledPixels) * 100;
            if (darkPercentage > 90) {
                alert("Dark/Fake photo detected. Please capture a clear face or environment.");
                return; 
            }
        } catch (e) {
            console.error("AI Check Failed, skipping...", e);
        }

        canvas.toBlob((blob) => {
            if(blob) { openEditor(blob, 'image', withAI); }
            else { alert("Capture failed. Try again."); }
        }, 'image/jpeg', 0.85); 
    }

    window.toggleAILens = function() { 
        isAIEnabled = !isAIEnabled; const scanner = document.getElementById('ai-scanner'); const btn = document.getElementById('btn-ai-lens');
        if(isAIEnabled) { scanner.style.display = 'block'; scanner.querySelector('.analyzing-text').style.display = 'block'; btn.classList.add('bg-cyan-500', 'border-cyan-200'); }
        else { scanner.style.display = 'none'; btn.classList.remove('bg-cyan-500', 'border-cyan-200'); }
    };

    let activeTextElement = null;
    window.addTextOverlay = function() {
        const container = document.getElementById('text-overlay-container');
        const text = prompt("Enter text:", "Sample Text");
        if(!text) return;
        
        const el = document.createElement('div');
        el.className = 'draggable-text';
        el.innerText = text;
        el.style.left = '50%';
        el.style.top = '50%';
        el.style.transform = 'translate(-50%, -50%)';
        
        let startX, startY, initialX, initialY;
        let scale = 1;

        el.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                startX = e.touches[0].clientX - el.offsetLeft;
                startY = e.touches[0].clientY - el.offsetTop;
            }
        });

        el.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1) {
                e.preventDefault();
                el.style.left = (e.touches[0].clientX - startX) + 'px';
                el.style.top = (e.touches[0].clientY - startY) + 'px';
                el.style.transform = `scale(${scale})`;
            }
        });

        el.onclick = () => {
            const fonts = ['Poppins', 'cursive', 'serif', 'monospace', 'fantasy'];
            const currentFont = el.style.fontFamily || 'Poppins';
            const nextFont = fonts[(fonts.indexOf(currentFont) + 1) % fonts.length];
            el.style.fontFamily = nextFont;
        };

        container.appendChild(el);
    };

    function openEditor(blob, type, withAI = false) { 
        editorState.currentBlob = blob; editorState.currentType = type; editorState.activeFilter = 'none';
        editorState.aiBonus = 0; 
        const url = URL.createObjectURL(blob); const img = document.getElementById('captured-img'); const vid = document.getElementById('captured-video');
        
        if (cropperInstance) cropperInstance.destroy();
        document.getElementById('btn-apply-crop').classList.add('hidden');
        document.getElementById('allow-save-toggle').checked = false;

        // Reset Draw state
        isDrawingMode = false;
        document.getElementById('draw-canvas').classList.add('hidden');
        document.getElementById('draw-color-picker').classList.add('hidden');
        document.getElementById('draw-color-picker').classList.remove('flex');
        clearDraw();

        if(type === 'image') {
            img.src = url; img.classList.remove('hidden'); vid.classList.add('hidden'); img.style.filter = 'none';
        } else {
            vid.src = url; vid.classList.remove('hidden'); img.classList.add('hidden');
            vid.play().catch(e => console.log(e));
        }

        const controls = document.getElementById('main-controls-container');
        if(controls) controls.style.display = 'none';
        
        const nav = document.getElementById('bottom-nav');
        if(nav) nav.style.display = 'none';
        
        document.getElementById('preview-screen').classList.remove('hidden'); 
        document.getElementById('preview-screen').classList.add('flex');
        document.getElementById('text-overlay-container').innerHTML = '';
        document.getElementById('ai-result-badge').style.display = withAI ? 'flex' : 'none';
    }

    window.closePreview = function() { 
        document.getElementById('preview-screen').classList.add('hidden'); 
        document.getElementById('preview-screen').classList.remove('flex');
        
        const controls = document.getElementById('main-controls-container');
        if(controls) controls.style.display = 'flex';
        
        const nav = document.getElementById('bottom-nav');
        if(nav) nav.style.display = 'flex';
        
        if (cropperInstance) {
            cropperInstance.destroy();
            cropperInstance = null;
            document.querySelectorAll('.insta-tool-btn').forEach(el => el.classList.remove('hidden'));
        }
        document.getElementById('btn-apply-crop').classList.add('hidden');
        document.getElementById('btn-rotate-crop').classList.add('hidden');
    };

    // DRAW TOOL LOGIC (ADVANCED)
    let isDrawingMode = false;
    let drawCtx = null;
    let currentDrawColor = '#ef4444';
    let drawIsDrawing = false;
    let lastDrawPos = null;

    function setupDrawListeners() {
        const canvas = document.getElementById('draw-canvas');
        
        const getTouchPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            return {
              x: (e.touches[0].clientX - rect.left) * (canvas.width / rect.width),
              y: (e.touches[0].clientY - rect.top) * (canvas.height / rect.height)
            };
        };
        const getMousePos = (e) => {
            const rect = canvas.getBoundingClientRect();
            return {
              x: (e.clientX - rect.left) * (canvas.width / rect.width),
              y: (e.clientY - rect.top) * (canvas.height / rect.height)
            };
        };

        const startDraw = (e) => {
            if(!isDrawingMode) return;
            drawIsDrawing = true;
            lastDrawPos = e.type.includes('mouse') ? getMousePos(e) : getTouchPos(e);
        };

        const draw = (e) => {
            if(!drawIsDrawing || !isDrawingMode || !drawCtx) return;
            e.preventDefault();
            const currentPos = e.type.includes('mouse') ? getMousePos(e) : getTouchPos(e);
            
            drawCtx.beginPath();
            drawCtx.moveTo(lastDrawPos.x, lastDrawPos.y);
            drawCtx.lineTo(currentPos.x, currentPos.y);
            drawCtx.stroke();
            
            lastDrawPos = currentPos;
        };

        const stopDraw = () => { drawIsDrawing = false; };

        canvas.addEventListener('touchstart', startDraw, {passive: false});
        canvas.addEventListener('touchmove', draw, {passive: false});
        canvas.addEventListener('touchend', stopDraw);
        
        canvas.addEventListener('mousedown', startDraw);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDraw);
        canvas.addEventListener('mouseleave', stopDraw);
    }

    window.toggleDrawMode = function() {
        if (editorState.currentType !== 'image') return alert("Only photos can be drawn on.");
        if (cropperInstance) closePreview(); 
        
        const canvas = document.getElementById('draw-canvas');
        const picker = document.getElementById('draw-color-picker');
        
        isDrawingMode = !isDrawingMode;
        if(isDrawingMode) {
            canvas.classList.remove('hidden');
            picker.classList.remove('hidden');
            picker.classList.add('flex');
            
            const img = document.getElementById('captured-img');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            drawCtx = canvas.getContext('2d');
            drawCtx.lineCap = 'round';
            drawCtx.lineJoin = 'round';
            
            setDrawColor('#ef4444');
            document.getElementById('brush-size-slider').value = 5;
        } else {
            canvas.classList.add('hidden');
            picker.classList.add('hidden');
            picker.classList.remove('flex');
        }
    };

    window.setBrushSize = function(size) {
        if(drawCtx) drawCtx.lineWidth = Math.max(2, (document.getElementById('draw-canvas').width / 1000) * size);
    };

    window.setEraser = function() {
        if(drawCtx) {
            drawCtx.globalCompositeOperation = "destination-out";
            drawCtx.lineWidth = Math.max(5, (document.getElementById('draw-canvas').width / 1000) * document.getElementById('brush-size-slider').value * 2);
        }
    };

    window.setDrawColor = function(color) {
        currentDrawColor = color;
        if(drawCtx) {
            drawCtx.globalCompositeOperation = "source-over";
            drawCtx.strokeStyle = color;
            setBrushSize(document.getElementById('brush-size-slider').value);
        }
    };

    window.clearDraw = function() {
        const canvas = document.getElementById('draw-canvas');
        if(drawCtx && canvas) {
            drawCtx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };

    window.applyDraw = function() {
        const canvas = document.getElementById('draw-canvas');
        const img = document.getElementById('captured-img');
        const picker = document.getElementById('draw-color-picker');
        
        showProcessing('Applying Draw...');
        
        const mergeCanvas = document.createElement('canvas');
        mergeCanvas.width = img.naturalWidth;
        mergeCanvas.height = img.naturalHeight;
        const mCtx = mergeCanvas.getContext('2d');
        
        mCtx.drawImage(img, 0, 0, mergeCanvas.width, mergeCanvas.height);
        mCtx.drawImage(canvas, 0, 0, mergeCanvas.width, mergeCanvas.height);
        
        mergeCanvas.toBlob((blob) => {
            editorState.currentBlob = blob;
            const url = URL.createObjectURL(blob);
            img.src = url;
            
            canvas.classList.add('hidden');
            picker.classList.add('hidden');
            picker.classList.remove('flex');
            isDrawingMode = false;
            clearDraw();
            hideProcessing();
        }, 'image/jpeg', 0.85);
    };

    window.confirmDiscard = function() { document.getElementById('discard-modal').style.display = 'flex'; };
    window.performDiscard = function() { document.getElementById('discard-modal').style.display = 'none'; closePreview(); };

    window.initCropMode = function() {
        if (typeof Cropper === 'undefined') {
            alert("Image editor is still loading. Please try again in a moment.");
            return;
        }
        if (editorState.currentType !== 'image') return alert("Only images can be cropped.");
        const img = document.getElementById('captured-img');
        
        // Hide other tools while cropping for a focused UI
        document.querySelectorAll('.insta-tool-btn').forEach(el => {
            if (el.id !== 'btn-rotate-crop' && el.id !== 'btn-apply-crop') el.classList.add('hidden');
        });

        cropperInstance = new Cropper(img, {
            aspectRatio: NaN, 
            viewMode: 1, 
            dragMode: 'move', 
            autoCropArea: 1, 
            restore: false, 
            guides: true, 
            highlight: false, 
            cropBoxMovable: true, 
            cropBoxResizable: true,
            zoomable: true,
            zoomOnTouch: true,
            wheelZoomRatio: 0.1,
            rotatable: true,
            scalable: true
        });
        document.getElementById('btn-apply-crop').classList.remove('hidden');
        document.getElementById('btn-rotate-crop').classList.remove('hidden');
    };

    window.applyCrop = function() {
        if (!cropperInstance) return;
        cropperInstance.getCroppedCanvas().toBlob((blob) => {
            editorState.currentBlob = blob; const url = URL.createObjectURL(blob);
            const img = document.getElementById('captured-img'); cropperInstance.destroy(); cropperInstance = null;
            img.src = url; 
            
            // Restore UI Buttons
            document.querySelectorAll('.insta-tool-btn').forEach(el => el.classList.remove('hidden'));
            document.getElementById('btn-apply-crop').classList.add('hidden');
            document.getElementById('btn-rotate-crop').classList.add('hidden');
        }, 'image/jpeg', 0.9);
    };

    window.openCloudStorage = function() {
        document.getElementById('cloud-storage-modal').classList.remove('hidden');
        document.getElementById('cloud-storage-modal').classList.add('flex');
        renderCloudGallery();
    };

    function renderCloudGallery() {
        const grid = document.getElementById('cloud-gallery-grid');
        if(!state.cloudFiles || state.cloudFiles.length === 0) {
            grid.innerHTML = '<div class="text-center py-20 text-gray-400 font-bold">No cams in gallery yet.</div>';
            return;
        }
        const grouped = state.cloudFiles.reduce((acc, file) => {
            const date = file.date || 'Unknown';
            if(!acc[date]) acc[date] = [];
            acc[date].push(file);
            return acc;
        }, {});
        grid.innerHTML = Object.entries(grouped).map(([date, items]) => `
            <div>
                <div class="date-header">${date}</div>
                <div class="grid grid-cols-3 gap-1">
                    ${items.map(it => `
                        <div class="aspect-square bg-gray-200 overflow-hidden cursor-pointer rounded-lg hover:opacity-80 transition" onclick="openChatMediaPreview('${it.url}', '${it.type}', null)">
                            ${it.type === 'image' ? `<img src="${it.url}" class="w-full h-full object-cover">` : `<div class="w-full h-full bg-black flex items-center justify-center text-white text-[8px] font-black tracking-widest"><i class="fas fa-play mr-1"></i> VIDEO</div>`}
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    window.uploadCurrentToCloud = async function() {
        if(!editorState.currentBlob) return;
        showProcessing('SAVING TO GALLERY...');
        try {
            let url = await uploadToCloudinary(editorState.currentBlob, editorState.currentType);
            const now = new Date();
            const fileData = { url: url, type: editorState.currentType, date: now.toLocaleDateString('en-GB'), time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }), ts: Date.now(), name: 'Cam_' + Date.now() };
            await userRef.child('files').push(fileData);
            hideProcessing(); alert('Saved to Gallery! ☁️');
        } catch (error) {
            hideProcessing();
            alert('Upload Failed: ' + error.message);
        }
    };

    let sendSelectionInterval = null;

    window.openSendSelection = function(isForward = false) {
        isForwardingMode = isForward;

        const modal = document.getElementById('send-selection-modal'); 
        modal.classList.remove('hidden'); modal.classList.add('flex');
        
        const estEarnContainer = document.getElementById('est-earn-container');
        if(isForward) {
            estEarnContainer.style.display = 'none';
            document.getElementById('btn-confirm-send').onclick = confirmForward;
            document.getElementById('btn-confirm-send').innerText = "Forward Now 🚀";
        } else {
            estEarnContainer.style.display = 'flex';
            document.getElementById('btn-confirm-send').onclick = confirmSend;
            document.getElementById('btn-confirm-send').innerText = "Send Now 🚀";
            updateEstEarn();
        }

        renderSendSelectionList();
        clearInterval(sendSelectionInterval);
        sendSelectionInterval = setInterval(renderSendSelectionList, 1000);
    };

    function renderSendSelectionList() {
        const list = document.getElementById('recipient-list');
        list.innerHTML = state.friends.filter(f => f.id !== 'global' && f.id !== 'camcash_official' && (!state.blockedUsers || !state.blockedUsers[f.id])).map(f => {
            const freshData = state.communityUsers.find(u => u.id === f.id);
            const rawPhoto = f.isGroup ? f.picUrl : (freshData && freshData.photoURL ? freshData.photoURL : f.photoURL);
            const displayPhoto = f.isGroup ? rawPhoto : getAvatarUrl(f.name, rawPhoto);
            const disappearingIcon = (f.disappearing && f.disappearing !== 'off') ? `<div class="absolute bottom-0 left-0 bg-purple-500 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center z-10"><i class="fas fa-stopwatch text-white text-[8px]"></i></div>` : '';

            const lastSent = f.lastSnapSentTime || 0;
            const timeLeft = (5 * 60 * 1000) - (Date.now() - lastSent);
            const isOnCooldown = timeLeft > 0 && !isForwardingMode;

            let actionHtml = '';
            let opacityClass = isOnCooldown ? 'opacity-50 pointer-events-none' : '';
            let toggleAction = isOnCooldown ? '' : `onclick="toggleRecipient('${f.id}', this)"`;

            if (isOnCooldown) {
                const mins = Math.floor(timeLeft / 60000);
                const secs = Math.floor((timeLeft % 60000) / 1000);
                actionHtml = `<span class="text-[10px] text-red-500 font-black font-mono tracking-widest"><i class="fas fa-clock"></i> ${mins}:${secs < 10 ? '0'+secs : secs}</span>`;
            } else {
                const isSelected = editorState.selectedRecipients.includes(f.id);
                const bgClass = isSelected ? 'bg-[var(--theme-dark-blue)] border-[var(--theme-dark-blue)]' : '';
                const iconHtml = isSelected ? '<i class="fas fa-check text-[10px] text-white"></i>' : '';
                actionHtml = `<div class="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center chk-circle transition-all ${bgClass}">${iconHtml}</div>`;
            }

            return `
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-[1.2rem] cursor-pointer hover:bg-gray-100 border border-gray-100 transition ${opacityClass}" ${toggleAction}>
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-white font-bold overflow-hidden relative shadow-inner ${state.onlineStatuses[f.id] ? 'ring-2 ring-green-500 ring-offset-1' : ''}">
                        <img src="${displayPhoto}" class="w-full h-full object-cover">
                        ${state.onlineStatuses[f.id] ? `<div class="online-dot" style="width:10px;height:10px;border-width:1.5px;"></div>` : ''}
                        ${disappearingIcon}
                    </div>
                    <p class="font-bold text-sm text-gray-800">${f.name}</p>
                </div>
                ${actionHtml}
            </div>
            `
        }).join('');
    }

    window.closeSendSelection = function() { 
        clearInterval(sendSelectionInterval);
        document.getElementById('send-selection-modal').classList.add('hidden'); 
    };
    
    window.toggleRecipient = function(id, el) {
         const idx = editorState.selectedRecipients.indexOf(id);
         if(idx > -1) {
             editorState.selectedRecipients.splice(idx, 1);
         } else {
             editorState.selectedRecipients.push(id);
         }
         renderSendSelectionList();
         if(!isForwardingMode) updateEstEarn();
    };

    function updateEstEarn() {
        const plan = state.plans.find(p => p.id === state.activePlan);
        const baseEarn = plan ? plan.earn : 0;
        
        let totalEstEarn = 0;
        const today = new Date().toLocaleDateString('en-CA');

        editorState.selectedRecipients.forEach(rid => {
            const friend = state.friends.find(f => f.id === rid);
            let snapsToThisFriend = 0;
            if (friend && friend.lastSnapSentDate === today) {
                snapsToThisFriend = friend.snapsSentToday || 0;
            }

            let earnPerSnap = baseEarn;
            if (snapsToThisFriend === 1) earnPerSnap = Math.max(0, baseEarn - 0.50);
            else if (snapsToThisFriend === 2) earnPerSnap = Math.max(0, baseEarn - 1.00);
            else if (snapsToThisFriend >= 3) earnPerSnap = 0;

            totalEstEarn += earnPerSnap;
        });

        const estEarnEl = document.getElementById('est-earn');
        if(estEarnEl) estEarnEl.innerText = totalEstEarn.toFixed(2);
    }

    window.confirmSend = async function() {
        if (state.chatDisabled) return alert("Admin has restricted your ability to send Cams/Messages.");

        if(editorState.selectedRecipients.length === 0) return alert("Select a recipient!");
        
        const generalCheck = EarningEngine.canSendSnap();
        if (!generalCheck.allowed) return alert(generalCheck.reason);

        closeSendSelection(); 
        closePreview(); 
        showScreen('chats');
        
        const inlineLoader = document.getElementById('chat-inline-loader');
        if(inlineLoader) {
            inlineLoader.classList.remove('hidden');
            inlineLoader.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sending Cams...';
        }

        try {
            let mediaUrl = await uploadToCloudinary(editorState.currentBlob, editorState.currentType);
            const plan = state.plans.find(p => p.id === state.activePlan);
            const baseEarn = plan.earn;
            
            const allowSave = document.getElementById('allow-save-toggle').checked;
            let successfulSends = 0;

            for (let rid of editorState.selectedRecipients) {
                const friendCheck = EarningEngine.canSendSnap(rid);
                if (!friendCheck.allowed) {
                    console.warn(`Skipped sending to ${rid}: ${friendCheck.reason}`);
                    continue; 
                }

                const friend = state.friends.find(f => f.id === rid);
                let snapsToThisFriend = 0;
                const today = new Date().toLocaleDateString('en-CA');
                if (friend && friend.lastSnapSentDate === today) {
                    snapsToThisFriend = friend.snapsSentToday || 0;
                }

                let earnPerSnap = baseEarn; 
                if (snapsToThisFriend === 1) earnPerSnap = Math.max(0, baseEarn - 0.50); 
                else if (snapsToThisFriend === 2) earnPerSnap = Math.max(0, baseEarn - 1.00); 
                else if (snapsToThisFriend >= 3) earnPerSnap = 0; 

                const chatId = myId < rid ? `${myId}_${rid}` : `${rid}_${myId}`; 
                const msgRef = db.ref('messages/' + chatId).push();
                
                await msgRef.set({
                    senderId: myId, senderName: myName, text: 'Sent a Cam 📸', 
                    mediaUrl: mediaUrl, type: 'snap', status: 'sent', reward: earnPerSnap, 
                    allowSave: allowSave,
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                }).then(() => {
                    if (rid && rid !== myId) {
                        window.sendOneSignalPush(rid, "New Cam 📸", `${myName} sent you a Cam!`, 'messages');
                    }
                }).catch(err => console.error("Push Error on Cam Send:", err));

                await userRef.child(`friends/${rid}`).transaction(friendData => {
                    if (friendData) {
                        friendData.lastSnapSentTime = firebase.database.ServerValue.TIMESTAMP;
                        if (friendData.lastSnapSentDate !== today) {
                            friendData.lastSnapSentDate = today;
                            friendData.snapsSentToday = 1;
                        } else {
                            friendData.snapsSentToday = (friendData.snapsSentToday || 0) + 1;
                        }
                    }
                    return friendData;
                });
                successfulSends++;
            }

            if(successfulSends > 0) {
                await userRef.update({ 
                    dailySnapCount: generalCheck.dailyCount + successfulSends, 
                    lastSnapDate: generalCheck.today 
                });
                playSendSound();
            }

            if(inlineLoader) {
                if(successfulSends > 0) {
                    inlineLoader.classList.replace('text-blue-600', 'text-green-600');
                    inlineLoader.classList.replace('bg-blue-50/80', 'bg-green-50/80');
                    inlineLoader.classList.replace('border-blue-100', 'border-green-100');
                    inlineLoader.innerHTML = `<i class="fas fa-check-circle"></i> Sent to ${successfulSends} friends!`;
                } else {
                    inlineLoader.classList.replace('text-blue-600', 'text-red-600');
                    inlineLoader.innerHTML = `<i class="fas fa-exclamation-circle"></i> Limit Reached for selected friends.`;
                }
                
                setTimeout(() => {
                    inlineLoader.classList.add('hidden');
                    inlineLoader.classList.replace('text-green-600', 'text-blue-600');
                    inlineLoader.classList.replace('bg-green-50/80', 'bg-blue-50/80');
                    inlineLoader.classList.replace('border-green-100', 'border-blue-100');
                    inlineLoader.classList.replace('text-red-600', 'text-blue-600');
                }, 2500);
            }

        } catch(e) {
            if(inlineLoader) {
                inlineLoader.classList.add('hidden');
            }
            alert(e.message); 
        }
    };

    window.confirmForward = async function() {
        if (state.chatDisabled) return alert("Chat disabled by Admin.");
        
        if(editorState.selectedRecipients.length === 0) return alert("Select a recipient!");
        for (let rid of editorState.selectedRecipients) {
            const chatId = myId < rid ? `${myId}_${rid}` : `${rid}_${myId}`; 
            const msgRef = db.ref('messages/' + chatId).push();
            let payload = {
                ...forwardMsgData,
                senderId: myId,
                senderName: myName,
                timestamp: firebase.database.ServerValue.TIMESTAMP,
                status: 'sent',
                isForwarded: true
            };
            delete payload.reactions; 
            delete payload.isPinned;
            
            await msgRef.set(payload).then(() => {
                if (rid && rid !== myId) {
                    window.sendOneSignalPush(rid, "Message Forwarded", `${myName} forwarded a message to you.`, 'messages');
                }
            }).catch(err => console.error("Push Error on Forward:", err));
        }
        playSendSound();
        closeSendSelection();
        showSystemNotification('Forwarded', 'Message forwarded successfully.', 'success');
    };

    function showProcessing(text) { document.getElementById('processing-text').innerText = text; document.getElementById('processing-modal').style.display = 'flex'; }
    function hideProcessing() { document.getElementById('processing-modal').style.display = 'none'; }
    
    window.renderFilterBar = function() {
        const html = filters.map(f => `<div class="flex flex-col items-center min-w-[70px] cursor-pointer group" onclick="applyFilter('${f.value}')"><div class="w-14 h-14 bg-gray-800 rounded-[1rem] border-2 border-white/20 mb-1 overflow-hidden group-active:scale-90 transition"><img src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=100" style="filter:${f.value}" class="w-full h-full object-cover"></div><span class="text-[9px] text-white font-bold uppercase tracking-widest">${f.name}</span></div>`).join('');
        document.getElementById('filter-bar-preview').innerHTML = html;
    };

    window.applyFilter = function(val) { document.getElementById('captured-img').style.filter = val; };
    
    let lastFriendsHTML = '';
    function renderFriends() {
        if(!document.getElementById('chats').classList.contains('active')) {
            state.pendingRender_friends = true;
            return;
        }

        const listContainer = document.getElementById('friend-list');
        if(!listContainer) return;

        let sortedFriends = [...state.friends]
            .filter(f => !state.blockedUsers || !state.blockedUsers[f.id])
            .sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;

                const msgA = state.lastMessages[a.id];
                const msgB = state.lastMessages[b.id];
                const timeA = msgA ? msgA.timestamp : 0;
                const timeB = msgB ? msgB.timestamp : 0;
                return timeB - timeA; 
            });

        const officialChat = {
            id: 'camcash_official',
            name: 'CamCash Official',
            color: 'bg-black',
            photoURL: appConfig.logoUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?auto=format&fit=crop&w=100&q=80',
            isOfficial: true
        };
        // Global chat removed
        sortedFriends.unshift(officialChat);

        if (sortedFriends.length === 0) {
            listContainer.innerHTML = '<div class="text-center py-10 opacity-50 font-bold">No chats yet. Add friends!</div>';
            return;
        }

        const newHTML = sortedFriends.map(f => {
            const lastMsg = state.lastMessages[f.id];
            
            let snippet = '';
            
            if(state.typingStatuses[f.id] && f.id !== 'camcash_official' && f.id !== 'global') {
                snippet = `<span class="text-[var(--theme-dark-blue)] font-black italic animate-pulse flex items-center gap-1">Typing<span class="flex gap-0.5 mb-0.5"><span class="w-1 h-1 bg-[var(--theme-dark-blue)] rounded-full animate-bounce"></span><span class="w-1 h-1 bg-[var(--theme-dark-blue)] rounded-full animate-bounce" style="animation-delay:0.2s"></span><span class="w-1 h-1 bg-[var(--theme-dark-blue)] rounded-full animate-bounce" style="animation-delay:0.4s"></span></span></span>`;
            } else if(state.chattingWithOther[f.id] && f.id !== 'camcash_official' && f.id !== 'global') {
                snippet = `<span class="text-indigo-500 font-bold italic">Chatting with someone...</span>`;
            } else if (f.id === 'camcash_official') {
                if (lastMsg) {
                    snippet = `<span class="text-[var(--theme-dark-blue)] font-bold">${lastMsg.text ? lastMsg.text.substring(0,30) + '...' : 'Announcement'}</span>`;
                } else {
                    snippet = `<span class="text-[var(--theme-dark-blue)] font-bold">Welcome to CamCash!</span>`;
                }
            } else if (f.id === 'global') {
                if (lastMsg) {
                    snippet = `<span class="text-gray-500 font-medium">${lastMsg.senderName ? lastMsg.senderName+': ' : ''}${lastMsg.text ? lastMsg.text.substring(0,30) + '...' : 'Media'}</span>`;
                } else {
                    snippet = `<span class="text-gray-500 font-medium">Join the community!</span>`;
                }
            } else if(lastMsg && lastMsg.type === 'snap') {
                snippet = (lastMsg.senderId === myId ? 
                    (lastMsg.status === 'viewed' ? '<span class="text-gray-400">Opened Cam</span>' : '<span class="text-gray-400">Sent Cam</span>') : 
                    (lastMsg.status === 'viewed' ? '<span class="text-gray-400">Expired</span>' : '<span class="text-red-500 font-black animate-pulse tracking-wide">Tap to View Cam 📸</span>'));
            } else if(lastMsg && lastMsg.type === 'destruct_image') {
                snippet = `<span class="text-red-500 font-bold"><i class="fas fa-bomb"></i> Destruct Photo</span>`;
            } else if(lastMsg && lastMsg.type === 'voice_effect') {
                snippet = `<span class="text-purple-500 font-bold"><i class="fas fa-magic"></i> Voice Magic</span>`;
            } else if(lastMsg && lastMsg.type === 'audio') {
                snippet = `<span class="text-gray-500 font-bold"><i class="fas fa-microphone text-blue-500"></i> Voice Note</span>`;
            } else if(lastMsg && lastMsg.type === 'poll') {
                snippet = `<span class="text-green-500 font-bold"><i class="fas fa-poll"></i> Poll: ${lastMsg.pollData.question.substring(0,15)}...</span>`;
            } else if (lastMsg) {
                snippet = `<span class="text-gray-500 font-medium">${lastMsg.senderId === myId ? 'You: ' : ''}${(lastMsg.text && lastMsg.text !== 'undefined') ? lastMsg.text.substring(0,30) + (lastMsg.text.length > 30 ? '...' : '') : 'Media'}</span>`;
            } else {
                snippet = '<span class="text-gray-400">Active Now</span>';
            }

            const earnTag = f.totalEarned ? `<div class="friend-earning-pill">₹${f.totalEarned.toFixed(2)}</div>` : '';
            const officialTag = f.isOfficial ? `<i class="fas fa-check-circle text-blue-500 ml-1 text-[10px]"></i>` : '';
            
            const unreadCount = state.unreadCounts[f.id] || 0;
            let unreadBadgeHtml = '';
            if(unreadCount > 0) {
                unreadBadgeHtml = `<div class="unread-badge">+${unreadCount}</div>`;
            }

            const freshData = state.communityUsers.find(u => u.id === f.id);
            const rawPhoto = freshData && freshData.photoURL ? freshData.photoURL : f.photoURL;
            const displayPhoto = getAvatarUrl(f.name, rawPhoto);
            const muteIcon = f.muted ? `<i class="fas fa-volume-mute text-gray-400 text-[10px] ml-1"></i>` : '';
            const pinIconHTML = f.isPinned ? `<i class="fas fa-thumbtack text-[10px] text-[var(--theme-dark-blue)] ml-1 transform rotate-45"></i>` : '';
            const isOnline = f.isOfficial || f.id === 'global' ? true : state.onlineStatuses[f.id];
            const disappearingIcon = (f.disappearing && f.disappearing !== 'off') ? `<div class="absolute bottom-0 left-0 bg-purple-500 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center z-10"><i class="fas fa-stopwatch text-white text-[8px]"></i></div>` : '';

            const friendData = state.communityUsers.find(u => u.id === f.id);
            let distHtml = '';
            if (state.myLocation && friendData && friendData.location) {
                const d = getDistance(state.myLocation.lat, state.myLocation.lng, friendData.location.lat, friendData.location.lng);
                distHtml = `<span class="text-[8px] font-bold text-blue-500 ml-1">${d}km</span>`;
            }

            return `
            <div class="flex items-center justify-between relative overflow-hidden friend-list-item"
                 onclick="openChatRoom('${f.id}', '${f.name}')"
                 onpointerdown="startFriendHold('${f.id}', '${f.name}')"
                 onpointerup="clearFriendHold()"
                 onpointercancel="clearFriendHold()"
                 onpointerleave="clearFriendHold()">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-white font-bold text-lg overflow-hidden relative shadow-inner ${isOnline ? 'ring-2 ring-green-500 ring-offset-1' : ''}" onclick="event.stopPropagation(); if('${f.id}' !== 'camcash_official' && '${f.id}' !== 'global') viewFullDP('${displayPhoto || ''}', '${f.name}', '${f.color || 'bg-blue-500'}', '${f.id}')">
                        <img src="${displayPhoto}" class="w-full h-full object-cover">
                        ${isOnline ? `<div class="online-dot hidden"></div>` : ''}
                        ${disappearingIcon}
                    </div>
                    <div class="flex-1 overflow-hidden pr-2">
                        <div class="flex items-center flex-wrap">
                            <p class="font-black text-gray-800 text-[14px] truncate mr-1">${f.name}</p>${distHtml}
                            ${f.isGroup ? '<span class="group-label">SQUAD</span>' : officialTag}
                            ${isOnline ? '<span class="active-label">ACTIVE</span>' : ''}
                            ${muteIcon} ${pinIconHTML}
                        </div>
                        <p class="text-[11px] text-gray-500 truncate mt-0.5">${snippet}</p>
                    </div>
                </div>
                <div class="flex flex-col items-end gap-1.5 shrink-0 ml-2">
                    ${earnTag}
                    ${unreadBadgeHtml}
                </div>
            </div>`;
        }).join(''); 
        if (newHTML === lastFriendsHTML) return;
        lastFriendsHTML = newHTML;
        requestAnimationFrame(() => {
            listContainer.innerHTML = newHTML;
        });
    }

    let friendHoldTimer;
    window.startFriendHold = function(id, name) {
        if(id === 'global' || id === 'camcash_official') return;
        friendHoldTimer = setTimeout(() => {
            activeContextId = id;
            openContextMenu(id, name, false);
            if(navigator.vibrate) navigator.vibrate(50);
        }, 600);
    };
    window.clearFriendHold = function() { clearTimeout(friendHoldTimer); };

    window.openChatSettings = function() {
        if(!currentChatId || currentChatId === 'global' || currentChatId === 'camcash_official') return;
        const targetFriend = state.friends.find(f => f.id === currentChatId);
        if(targetFriend) {
            activeContextId = currentChatId;
            openContextMenu(currentChatId, targetFriend.name, true); 
        }
    };

    function openContextMenu(id, name, fromChat = false) {
        const menu = document.getElementById('friend-context-menu');
        const muteText = document.getElementById('mute-text');
        const muteIconBox = document.getElementById('mute-icon-box');
        const muteIcon = document.getElementById('mute-icon');
        const pinText = document.getElementById('pin-chat-text');
        const pinIconBox = document.getElementById('pin-chat-icon-box');
        const pinIcon = document.getElementById('pin-chat-icon');
        const statsSec = document.getElementById('context-menu-stats');
        
        const friend = state.friends.find(f => f.id === id);
        if (!friend) return;
        
        if (statsSec) {
            statsSec.classList.remove('hidden');
            document.getElementById('context-stat-rev').innerText = '₹' + (friend.totalEarned || 0).toFixed(2);
            document.getElementById('context-stat-views').innerText = friend.snapsViewed || 0;
        }

        if(friend.muted) {
            muteText.innerText = "Unmute Notifications";
            muteIconBox.className = "w-9 h-9 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center";
            muteIcon.className = "fas fa-volume-up text-sm";
        } else {
            muteText.innerText = "Mute Notifications";
            muteIconBox.className = "w-9 h-9 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center";
            muteIcon.className = "fas fa-volume-mute text-sm";
        }

        if(friend.isPinned) {
            pinText.innerText = "Unpin Chat";
            pinIconBox.className = "w-9 h-9 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center";
            pinIcon.className = "fas fa-thumbtack-slash text-sm";
        } else {
            pinText.innerText = "Pin Chat";
            pinIconBox.className = "w-9 h-9 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center";
            pinIcon.className = "fas fa-thumbtack text-sm";
        }

        menu.style.display = 'flex';
    }

    window.closeContextMenu = function() { document.getElementById('friend-context-menu').style.display = 'none'; activeContextId = null; };

    window.toggleMute = function() {
        if(!activeContextId) return;
        const friend = state.friends.find(f => f.id === activeContextId);
        const isMuted = friend.muted || false;
        userRef.child(`friends/${activeContextId}/muted`).set(!isMuted);
        closeContextMenu();
    };

    window.togglePinChat = function() {
        if(!activeContextId) return;
        const friend = state.friends.find(f => f.id === activeContextId);
        const isPinned = friend.isPinned || false;
        userRef.child(`friends/${activeContextId}/isPinned`).set(!isPinned);
        closeContextMenu();
    };

    window.blockUserFromList = async function() {
        if(!activeContextId) return;
        if(confirm("Block this user? You won't receive their messages and they will be removed from your chat list.")) {
            const targetId = activeContextId;
            await userRef.child(`blocked/${targetId}`).set(true);
            
            if (currentChatId === targetId) {
                closeChatRoom();
            }
            closeContextMenu();
            alert("User blocked successfully.");
        }
    };

    window.unblockUser = async function(targetId) {
        if(confirm("Unblock this user?")) {
            await userRef.child(`blocked/${targetId}`).remove();
            alert("User unblocked successfully.");
            if(document.getElementById('blocked-users-screen').classList.contains('active')){
                renderBlockedUsers();
            }
        }
    };

    function renderBlockedUsers() {
        const list = document.getElementById('blocked-users-list');
        const blockedIds = Object.keys(state.blockedUsers || {});
        if(blockedIds.length === 0) {
            list.innerHTML = '<div class="text-center py-10 text-gray-400 font-bold text-xs italic">No blocked users.</div>';
            return;
        }
        
        let html = '';
        blockedIds.forEach(id => {
            const u = state.communityUsers.find(x => x.id === id) || { name: 'Unknown User', id: id };
            html += `
            <div class="flex items-center justify-between p-3.5 border border-gray-100 bg-white hover:bg-gray-50 rounded-2xl transition mb-2 shadow-sm">
                <p class="font-bold text-sm text-gray-800"><i class="fas fa-user-slash text-red-400 mr-2"></i> ${u.name}</p>
                <button onclick="unblockUser('${id}')" class="px-5 py-2 bg-blue-50 border border-blue-100 text-blue-600 text-xs font-black uppercase tracking-widest rounded-full active:scale-95 transition">Unblock</button>
            </div>`;
        });
        list.innerHTML = html;
    }

    window.clearChatFromList = async function() {
        if(!activeContextId) return;
        
        const isFirstTime = !localStorage.getItem('clear_chat_prompt_shown');
        const confirmMsg = "Are you sure you want to clear the entire chat history? This will delete messages from BOTH ends forever!";
        
        if(confirm(confirmMsg)) {
            if (isFirstTime) {
                alert("This is a Very Powerful Feature! Chat will now be wiped from both devices.");
                localStorage.setItem('clear_chat_prompt_shown', 'true');
            }
            
            const targetId = activeContextId;
            const chatId = myId < targetId ? `${myId}_${targetId}` : `${targetId}_${myId}`;
            await db.ref(`messages/${chatId}`).remove();
            closeContextMenu();
            showSystemNotification("Chat Cleared", "Entire conversation deleted for both users.", "success");
        }
    };

    window.openDisappearingSettings = function() { console.log("Disappearing messages removed.");
        document.getElementById('friend-context-menu').style.display = 'none';
        document.getElementById('disappearing-modal').style.display = 'flex';
        const friend = state.friends.find(f => f.id === activeContextId);
        const currentSetting = friend.disappearing || 'off';
        
        document.getElementById('disp-check-off').classList.add('hidden');
        document.getElementById('disp-check-after_seen').classList.add('hidden');
        document.getElementById('disp-check-24h').classList.add('hidden');
        document.getElementById('disp-check-7d').classList.add('hidden');
        
        if(currentSetting === '24h') document.getElementById('disp-check-24h').classList.remove('hidden');
        else if(currentSetting === '7d') document.getElementById('disp-check-7d').classList.remove('hidden');
        else if(currentSetting === 'after_seen') document.getElementById('disp-check-after_seen').classList.remove('hidden');
        else document.getElementById('disp-check-off').classList.remove('hidden');
    };

    window.setDisappearing = function(val) {
        if(!activeContextId) return;
        userRef.child(`friends/${activeContextId}/disappearing`).set(val);
        document.getElementById('disappearing-modal').style.display = 'none';
        activeContextId = null;
    };

    window.scrollToMessage = function(msgId) {
        const bubble = document.querySelector(`[data-msg-id="${msgId}"]`);
        if(bubble) {
            bubble.scrollIntoView({ behavior: 'smooth', block: 'center' });
            bubble.classList.add('reply-pulse');
            setTimeout(() => bubble.classList.remove('reply-pulse'), 2000);
        }
    };

    // FLAWLESS SCROLL TO BOTTOM FIX
    window.scrollToTop = function() {
        const container = document.getElementById('chat-messages');
        if(container) container.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.scrollToBottom = function(smooth = true) {
        const container = document.getElementById('chat-messages');
        if(container) {
            requestAnimationFrame(() => {
                if (smooth) {
                    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
                } else {
                    container.scrollTop = container.scrollHeight;
                }
            });
        }
    };

    // --- LIVE TYPING BUBBLE IN CHAT ---
    function showTypingBubble(friendId) {
        let container = document.getElementById('typing-indicator-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'typing-indicator-container';
            container.className = 'flex items-end received-wrap mb-3 relative w-full opacity-0 transform translate-y-4 transition-all duration-300';
            
            const chatMsgs = document.getElementById('chat-messages');
            if (chatMsgs) chatMsgs.appendChild(container);
        }

        const friend = state.friends.find(f => f.id === friendId);
        const name = friend ? friend.name : 'User';
        const photo = friend ? friend.photoURL : null;
        const freshData = state.communityUsers.find(u => u.id === friendId);
        const rawPhoto = freshData && freshData.photoURL ? freshData.photoURL : photo;
        const dpSrc = getAvatarUrl(name, rawPhoto);

        container.innerHTML = `
            <div class="chat-bubble received !bg-white/90 !backdrop-blur !px-4 !py-3 !rounded-2xl shadow-sm border border-blue-200 flex items-center gap-3">
                <img src="${dpSrc}" class="w-8 h-8 rounded-full object-cover shadow-md bg-gray-100 border-2 border-white">
                <div class="flex flex-col">
                    <span class="text-[8px] font-black text-blue-500 uppercase tracking-widest">${name} is typing...</span>
                    <div class="flex items-center gap-1.5 mt-1">
                        <span class="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></span>
                        <span class="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style="animation-delay: 0.15s"></span>
                        <span class="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style="animation-delay: 0.3s"></span>
                    </div>
                </div>
            </div>
        `;

        requestAnimationFrame(() => {
            container.classList.remove('opacity-0', 'translate-y-4');
        });
        scrollToBottom(true);
    }

    function hideTypingBubble() {
        const container = document.getElementById('typing-indicator-container');
        if (container) {
            container.classList.add('opacity-0', 'translate-y-4');
            setTimeout(() => { if(container && container.parentNode) container.remove(); }, 300);
        }
    }


    let chatPresenceListenerRef = null;

    // Group functions removed per user request.

    window.openChatRoom = function(id, n) {
        if (!db) return;
        
        // Anti-Double Load Fix
        if (currentChatId === id && document.getElementById('chat-room').classList.contains('active-smooth-chat')) return;

        if (state.chatDisabled) {
            alert("Account Restriction: Your chat privileges have been disabled by Admin.");
            return;
        }

        if(appConfig.modules && !appConfig.modules.chat) {
            alert("Chat messaging is temporarily disabled by Admin.");
            return;
        }
        
        if (currentChatId) {
            const oldChatId = currentChatId === 'global' ? 'global' : (currentChatId === 'camcash_official' ? 'camcash_official' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`));
            db.ref('messages/' + oldChatId).off();
            if (chatPresenceListenerRef) db.ref(chatPresenceListenerRef).off();
        }

        currentChatId = id; 
        currentGroupId = id.startsWith('group_') ? id : null;
        exitMultiSelect(); 
        messagesToDeleteOnExit = [];
        currentChatDataRaw = null;
        hideTypingBubble();
        
        const inputReset = document.getElementById('msg-input');
        if(inputReset) {
            inputReset.value = '';
            toggleSendButton();
        }
        
        document.getElementById('chat-room').classList.remove('hidden'); 
        document.getElementById('chat-room').classList.add('active-smooth-chat');
        document.getElementById('bottom-nav').style.display = 'none';
        document.getElementById('main-controls-container') ? document.getElementById('main-controls-container').style.display = 'none' : null;
        
        const targetFriend = state.friends.find(f => f.id === id);
        const isDisappearing = targetFriend && targetFriend.disappearing && targetFriend.disappearing !== 'off';
        document.getElementById('chat-user-name').innerHTML = n + (isDisappearing ? ' <i class="fas fa-stopwatch text-purple-500 ml-1 text-[10px]"></i>' : '');

        const statusEl = document.getElementById('chat-user-status');
        statusEl.innerHTML = '<span class="text-gray-400">Loading...</span>';

        const container = document.getElementById('chat-messages');
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-24 opacity-60">
                <div class="radar-spinner !border-t-[var(--theme-dark-blue)] snappy-loader"></div>
                <p class="font-black text-[10px] text-[var(--theme-dark-blue)] tracking-widest uppercase mt-4">Syncing Secure Chat...</p>
            </div>`;
        
        const userImg = document.getElementById('chat-user-img');
        
        let displayPhoto = targetFriend ? targetFriend.photoURL : null;
        if(targetFriend) {
            const freshData = state.communityUsers.find(u => u.id === id);
            if(freshData && freshData.photoURL) displayPhoto = freshData.photoURL;
        }
        
        if (id === 'camcash_official') {
            displayPhoto = appConfig.logoUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?auto=format&fit=crop&w=100&q=80';
        } else if (id === 'global') {
            displayPhoto = 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=100&q=80';
        }

        const dpSrc = getAvatarUrl(n, displayPhoto);
        userImg.innerHTML = `<img src="${dpSrc}" class="w-full h-full object-cover">`;
        userImg.className = "w-9 h-9 rounded-full flex items-center justify-center text-white font-bold overflow-hidden cursor-pointer bg-gray-100 relative shadow-sm border border-black/5";

        const inputContainer = document.getElementById('main-chat-input-container');
        const blockedBanner = document.getElementById('blocked-chat-banner');
        const isBlocked = state.blockedUsers && state.blockedUsers[id];
        
        if (isBlocked) {
            inputContainer.style.display = 'none';
            blockedBanner.classList.remove('hidden');
            blockedBanner.classList.add('block');
        } else if (id === 'camcash_official') {
            inputContainer.style.display = 'none';
            blockedBanner.classList.remove('hidden');
            blockedBanner.classList.add('block');
            blockedBanner.innerText = "Only Admin can post here.";
            blockedBanner.onclick = null;
        } else {
            inputContainer.style.display = 'flex';
            blockedBanner.classList.add('hidden');
            blockedBanner.classList.remove('block');
        }

        // Instant Unread Clears
        if (state.unreadCounts[id] > 0) {
            state.unreadCounts[id] = 0;
            updateRequestBadge();
            if(document.getElementById('chats').classList.contains('active')) renderFriends();
        }

        if (id === 'camcash_official') {
            if (officialChatRef) officialChatRef.off();
            officialChatRef = db.ref('messages/camcash_official');
            officialChatRef.on('value', snap => {
                const data = snap.val();
                currentChatDataRaw = data;
                renderMessages(data, true);
                setTimeout(() => scrollToBottom(false), 50);
                localStorage.setItem('camcash_official_read_time', Date.now());
            });
            statusEl.innerHTML = '<span class="text-blue-600"><i class="fas fa-check-circle"></i> Official Updates</span>';
        } else if (id === 'global') {
            if (globalChatRef) globalChatRef.off();
            globalChatRef = db.ref('messages/global');
            globalChatRef.on('value', snap => {
                const data = snap.val();
                currentChatDataRaw = data;
                renderMessages(data, true);
                setTimeout(() => scrollToBottom(false), 50);
                localStorage.setItem('camcash_global_read_time', Date.now());
            });
            statusEl.innerHTML = '<span class="text-green-600">Global Chat</span>';
        } else {
            const chatId = id.startsWith('group_') ? id : (myId < id ? `${myId}_${id}` : `${id}_${myId}`); 
            
            chatPresenceListenerRef = `users/${id}/presence`;
            db.ref(chatPresenceListenerRef).on('value', snap => {
                const p = snap.val();
                if(p) {
                    state.onlineStatuses[id] = (p.state === 'online');
                    if(p.typingTo === myId) {
                        statusEl.innerHTML = '<span class="text-[var(--theme-dark-blue)] animate-pulse font-black tracking-wide">Typing...</span>';
                        userImg.classList.add('typing-glow'); 
                        showTypingBubble(id);
                    } else if (p.typingTo && p.typingTo !== myId && p.show_chat_activity) {
                        statusEl.innerHTML = '<span class="text-indigo-500 font-bold italic">Chatting with someone...</span>';
                        userImg.classList.remove('typing-glow');
                        hideTypingBubble();
                    } else {
                        userImg.classList.remove('typing-glow');
                        hideTypingBubble();
                        if(p.state === 'online') {
                            statusEl.innerHTML = '<span class="text-green-600 font-bold">Online 🟢</span>';
                        } else {
                            let lastSeenText = 'Offline';
                            if(p.last_changed) {
                                const diff = Date.now() - p.last_changed;
                                if (diff < 60000) lastSeenText = 'Last seen just now';
                                else if (diff < 3600000) lastSeenText = `Last seen ${Math.floor(diff/60000)}m ago`;
                                else if (diff < 86400000) lastSeenText = `Last seen ${Math.floor(diff/3600000)}h ago`;
                                else lastSeenText = `Last seen ${formatDate(p.last_changed)}`;
                            }
                            statusEl.innerHTML = `<span class="text-gray-500 font-medium">${lastSeenText}</span>`;
                        }
                    }
                } else {
                    state.onlineStatuses[id] = false;
                    statusEl.innerHTML = '<span class="text-gray-400">Offline</span>';
                    userImg.classList.remove('typing-glow');
                    hideTypingBubble();
                }
                if(currentChatDataRaw) renderMessages(currentChatDataRaw, false);
            });

            db.ref('messages/' + chatId).off();
            
            db.ref('messages/' + chatId).on('value', snap => {
                const data = snap.val();
                currentChatDataRaw = data;
                
                let updates = {};
                let hasPinned = false;
                if(data) {
                    Object.keys(data).forEach(k => {
                        if(data[k].isPinned) hasPinned = true;
                        if(data[k].senderId !== myId && data[k].status !== 'read' && data[k].type !== 'snap' && data[k].type !== 'destruct_image' && (!data[k].unlockTime || data[k].unlockTime <= Date.now())) {
                            updates[`${k}/status`] = 'read';
                        }
                    });
                    if(Object.keys(updates).length > 0) db.ref('messages/' + chatId).update(updates);
                }

                const pinBadge = document.getElementById('pin-badge');
                if(hasPinned) pinBadge.classList.remove('hidden');
                else pinBadge.classList.add('hidden');

                const infoBtn = document.querySelector('.info-button-header.fa-info-circle');
                if(currentGroupId) infoBtn.onclick = openGroupInfo;
                else infoBtn.onclick = openChatSettings;

                renderMessages(data, false);
                setTimeout(() => scrollToBottom(false), 50); 
            });
        }
    };

    function formatTime(ts) {
        if(!ts) return '';
        const date = new Date(ts);
        let hours = date.getHours();
        let minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        return hours + ':' + minutes + ' ' + ampm;
    }

    function formatDate(ts) {
        if(!ts) return '';
        const date = new Date(ts);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if(date.toDateString() === today.toDateString()) return 'Today';
        if(date.toDateString() === yesterday.toDateString()) return 'Yesterday';
        
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function formatTextWithInteractiveCards(text) {
        if (!text) return text;
        
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        let formatted = text.replace(urlRegex, (match) => {
            let domain = "";
            try { domain = new URL(match).hostname; } catch(e) { domain = match; }
            
            const isMe = text.includes('sent');
            const cardBg = "bg-white";
            const textColor = "text-gray-800";
            const iconUrl = `https://unavatar.io/${domain}?fallback=https://cdn-icons-png.flaticon.com/512/2874/2874312.png`;
            
            return `
            <div class="my-2 w-full max-w-[280px] group/link" onclick="event.stopPropagation()">
                <a href="${match}" target="_blank" class="block ${cardBg} rounded-2xl overflow-hidden shadow-lg border border-gray-100 transition-all duration-300 active:scale-95 no-underline hover:shadow-xl">
                    <div class="relative h-24 w-full bg-gray-100 flex items-center justify-center overflow-hidden">
                        <div class="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10"></div>
                        <img src="https://logo.clearbit.com/${domain}?size=250" onerror="this.style.display='none'" class="absolute inset-0 w-full h-full object-cover opacity-20 blur-[1px]">
                        
                        <div class="relative z-10 flex flex-col items-center gap-2">
                            <div class="w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center p-2.5 transform group-hover/link:scale-110 transition-transform">
                                <img src="${iconUrl}" class="w-full h-full object-contain">
                            </div>
                        </div>
                        
                        <div class="absolute bottom-2 right-2">
                            <div class="bg-black/20 backdrop-blur-md px-2 py-1 rounded-lg border border-white/20">
                                <i class="fas fa-external-link-alt text-[8px] text-white"></i>
                            </div>
                        </div>
                    </div>
                    
                    <div class="p-3.5">
                        <p class="text-[10px] font-black text-[var(--theme-dark-blue)] uppercase tracking-[1.5px] mb-1 truncate">${domain}</p>
                        <p class="text-xs font-bold ${textColor} tracking-tight leading-snug line-clamp-2">Click to visit the official website for more details</p>
                        <div class="flex items-center gap-1.5 mt-2.5">
                            <div class="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                            <span class="text-[9px] text-gray-400 font-black uppercase tracking-widest">Secure Link Detected</span>
                        </div>
                    </div>
                </a>
            </div>`;
        });

        const phoneRegex = /(?:\+?91[\-\s]?)?[6-9]\d{4}[\-\s]?\d{5}/g;
        formatted = formatted.replace(phoneRegex, (match) => {
            const cleanNumber = match.replace(/[\-\s\+]/g, '');
            const actualNumber = cleanNumber.length > 10 ? cleanNumber : '91' + cleanNumber; 
            
            return `
            <div class="mt-2 mb-2 bg-white border border-gray-100 rounded-2xl p-3 shadow-md w-full max-w-[240px]" onclick="event.stopPropagation()">
                <div class="flex items-center gap-3 mb-3">
                    <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center shadow-inner"><i class="fas fa-phone-alt text-sm"></i></div>
                    <div class="flex-1 overflow-hidden">
                        <p class="text-[13px] font-black text-gray-800 truncate tracking-wide">${match}</p>
                        <p class="text-[8px] text-gray-400 uppercase tracking-widest font-black">Smart Contact</p>
                    </div>
                </div>
                <div class="flex gap-2">
                    <a href="tel:${match}" class="flex-1 bg-gray-900 text-white text-[10px] font-black py-2.5 rounded-xl text-center active:scale-95 transition uppercase tracking-widest"><i class="fas fa-phone-alt mr-1.5"></i> Call</a>
                    <a href="https://wa.me/${actualNumber}" target="_blank" class="flex-1 bg-green-500 text-white text-[10px] font-black py-2.5 rounded-xl text-center active:scale-95 transition uppercase tracking-widest"><i class="fab fa-whatsapp mr-1.5"></i> WhatsApp</a>
                </div>
            </div>
            `;
        });

        if (!text.includes('http') && !text.match(phoneRegex)) {
            return text;
        }

        return formatted;
    }

    window.insertEmoji = function(emoji) {
        const input = document.getElementById('msg-input');
        input.value += emoji;
        input.focus();
        toggleSendButton();
        
        if (['❤️', '😂', '🔥', '💸', '✨'].includes(emoji)) {
            setTimeout(() => sendMessage(), 100);
        }
    };
    
    window.toggleSendButton = function() {
        const input = document.getElementById('msg-input');
        const sendBtn = document.getElementById('inline-send-btn');
        const micBtn = document.getElementById('inline-mic-btn');
        const magicBtn = document.getElementById('btn-magic-voice');
        const plusBtn = document.getElementById('btn-plus-attachment');
        const scheduleBtn = document.getElementById('btn-schedule-msg');
        const gippyBtn = document.getElementById('btn-gippy');
        
        if (input.value.trim().length > 0) {
            sendBtn.classList.remove('hidden');
            sendBtn.classList.add('flex');
            if(micBtn) micBtn.style.display = 'none';
            if(magicBtn) magicBtn.style.display = 'none';
            if(plusBtn) plusBtn.style.display = 'none';
            if(scheduleBtn) scheduleBtn.style.display = 'flex';
            if(gippyBtn) gippyBtn.style.display = 'none';
        } else {
            sendBtn.classList.add('hidden');
            sendBtn.classList.remove('flex');
            if(micBtn) micBtn.style.display = 'flex';
            if(magicBtn) magicBtn.style.display = 'flex';
            if(plusBtn) plusBtn.style.display = 'flex';
            if(scheduleBtn) scheduleBtn.style.display = 'flex';
            if(gippyBtn) gippyBtn.style.display = 'flex';
        }
    };

    window.enterMultiSelect = function(msgId) {
        if(!isMultiSelectMode) {
            isMultiSelectMode = true;
            selectedMessages.clear();
            document.getElementById('multi-select-header').classList.remove('hidden');
            document.getElementById('multi-select-header').classList.add('flex');
            const chatMsgs = document.getElementById('chat-messages');
            if(chatMsgs) chatMsgs.classList.add('in-multi-select');
            toggleMessageSelect(msgId);
        }
    };

    window.exitMultiSelect = function() {
        isMultiSelectMode = false;
        selectedMessages.clear();
        const header = document.getElementById('multi-select-header');
        if(header) {
            header.classList.add('hidden');
            header.classList.remove('flex');
        }
        const chatMsgs = document.getElementById('chat-messages');
        if(chatMsgs) chatMsgs.classList.remove('in-multi-select');
        document.querySelectorAll('.msg-selected').forEach(el => el.classList.remove('msg-selected'));
    };

    window.toggleMessageSelect = function(msgId) {
        const el = document.querySelector(`[data-msg-id="${msgId}"]`);
        if(!el) return;
        if(selectedMessages.has(msgId)) {
            selectedMessages.delete(msgId);
            el.classList.remove('msg-selected');
        } else {
            selectedMessages.add(msgId);
            el.classList.add('msg-selected');
        }
        if(selectedMessages.size === 0) {
            exitMultiSelect();
        } else {
            document.getElementById('multi-select-count').innerText = `${selectedMessages.size} Selected`;
        }
    };

    window.deleteSelectedMessages = async function() {
        if(selectedMessages.size === 0 || !currentChatId) return;
        if(currentChatId === 'camcash_official') return alert("Cannot delete official messages.");
        if(confirm(`Delete ${selectedMessages.size} messages?`)) {
            showProcessing('Deleting...');
            const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
            
            setTimeout(async () => {
                for(let msgId of selectedMessages) {
                    await db.ref(`messages/${chatId}/${msgId}`).remove();
                }
                hideProcessing();
                exitMultiSelect();
            }, 500);
        }
    };

    window.pinMessage = async function(msgId) {
        if (!currentChatId || currentChatId === 'camcash_official' || currentChatId === 'global') return;
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        await db.ref(`messages/${chatId}/${msgId}`).update({ isPinned: true });
    };

    window.unpinMessage = async function(msgId) {
        if (!currentChatId || currentChatId === 'camcash_official' || currentChatId === 'global') return;
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        await db.ref(`messages/${chatId}/${msgId}/isPinned`).remove();
        renderPinnedMessages();
    };

    window.openPinnedMessages = function() {
        document.getElementById('pinned-messages-modal').classList.remove('hidden');
        document.getElementById('pinned-messages-modal').classList.add('flex');
        renderPinnedMessages();
    };

    window.closePinnedMessages = function() {
        document.getElementById('pinned-messages-modal').classList.add('hidden');
        document.getElementById('pinned-messages-modal').classList.remove('flex');
    };

    function renderPinnedMessages() {
        const list = document.getElementById('pinned-messages-list');
        if(!currentChatDataRaw) {
            list.innerHTML = '<p class="text-center text-gray-400 mt-10 text-xs font-bold">No messages in this chat.</p>';
            return;
        }
        
        const pinned = Object.entries(currentChatDataRaw).filter(([k, v]) => v.isPinned);
        
        if(pinned.length === 0) {
            list.innerHTML = '<div class="text-center mt-10"><i class="fas fa-thumbtack text-4xl text-gray-300 mb-3"></i><p class="text-gray-500 font-bold text-sm">No Pinned Messages</p><p class="text-[10px] text-gray-400 mt-1">Select a message and pin it here.</p></div>';
            return;
        }
        
        list.innerHTML = pinned.map(([k, v]) => `
            <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-3 relative">
                <button onclick="unpinMessage('${k}')" class="absolute top-3 right-3 text-red-500 text-[10px] font-bold bg-red-50 px-2 py-1 rounded active:scale-90"><i class="fas fa-thumbtack-slash"></i> Unpin</button>
                <p class="text-[9px] font-black text-gray-400 uppercase mb-1 tracking-widest">${v.user || v.senderName}</p>
                <div class="text-sm text-gray-800 font-bold mb-2">${v.text ? formatTextWithInteractiveCards(v.text) : (v.type === 'snap' ? '📸 Cam' : 'Media')}</div>
                <p class="text-[8px] text-gray-400 font-mono tracking-widest uppercase">${formatDate(v.timestamp)} ${formatTime(v.timestamp)}</p>
            </div>
        `).join('');
    }

    window.handleTouchEndWrapper = function(e, el, msgId, isMe, actionType) {
        handleSwipeEnd(e); 
        if (isMultiSelectMode) {
            handleChatTap(e, el, msgId, isMe, actionType);
            return;
        }
        if (!el.classList.contains('bubble-swiping-active')) {
            const currentTime = new Date().getTime();
            const tapLength = currentTime - lastChatTap;
            
            if (tapLength < 300 && tapLength > 0) {
                if(navigator.vibrate) navigator.vibrate([50]);
                playCustomSound('pop');

                const isPinned = el.querySelector('.fa-thumbtack') !== null;
                showEmojiBar(el, msgId, isPinned);
                
                const heart = document.createElement('div');
                heart.innerHTML = '✨';
                heart.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(0);font-size:3.5rem;transition:0.4s cubic-bezier(0.34, 1.56, 0.64, 1);z-index:100;pointer-events:none;filter:drop-shadow(0 5px 15px rgba(0,0,0,0.2));';
                el.style.position = 'relative'; 
                el.appendChild(heart);
                
                requestAnimationFrame(()=> heart.style.transform = 'translate(-50%,-50%) scale(1.2)');
                setTimeout(() => heart.style.opacity = '0', 600);
                setTimeout(() => heart.remove(), 1000);
                
                e.preventDefault();
            } else {
                handleChatTap(e, el, msgId, isMe, actionType);
            }
            lastChatTap = currentTime;
        }
    };

    function handleChatTap(e, el, msgId, isMe, actionType) {
        e.stopPropagation();
        if(isMultiSelectMode) {
            toggleMessageSelect(msgId);
            return;
        }
        const msg = currentChatDataRaw ? currentChatDataRaw[msgId] : null;
        if(!msg && actionType !== 'bingo_invite' && actionType !== 'snap') return;

        if(actionType === 'snap') {
            if (isMe) return alert("You cannot view your own cams.");
            if (msg.status === 'viewed') return alert("This Cam has expired.");
            viewSnap(msgId, msg.senderId, msg.reward, msg.mediaUrl, msg.allowSave, msg.timestamp);
        } else if(actionType === 'bingo_invite') {
            const gameId = el.getAttribute('data-game-id');
            const status = el.getAttribute('data-status');
            const isCreator = el.getAttribute('data-creator') === 'true';
            if(status === 'pending' && !isCreator) acceptBingoChallenge(msgId, gameId);
            else openActiveBingo(gameId);
        } else if(actionType === 'voice_effect') {
            const audioUrl = el.getAttribute('data-url');
            if(audioUrl) playVoiceEffect(audioUrl, el);
        }
    }

    // --- VOICE EFFECTS ---
    window.toggleVoiceEffectMenu = function(e) {
        if(e) e.stopPropagation();
        const menu = document.getElementById('voice-effect-menu');
        const isVisible = !menu.classList.contains('hidden');
        closeAllChatPopups();
        if(!isVisible) {
            menu.classList.remove('hidden');
            renderVoiceEffects();
        } else {
            menu.classList.add('hidden');
        }
    };

    function renderVoiceEffects() {
        const menu = document.getElementById('voice-effect-menu');
        const effects = state.voiceEffects && state.voiceEffects.length > 0 ? state.voiceEffects : [];
        if(effects.length === 0) {
            menu.innerHTML = '<span class="text-xs text-gray-500 font-bold p-2">No effects loaded.</span>';
            return;
        }

        menu.innerHTML = effects.map(e => `
            <div class="flex flex-col items-center bg-white border border-gray-100 shadow-sm rounded-[1rem] p-2.5 cursor-pointer hover:bg-purple-50 active:scale-95 transition min-w-[65px]" onclick="sendVoiceEffect('${e.url}', '${e.icon}', '${e.title}')">
                <span class="text-3xl mb-1.5 drop-shadow-sm">${e.icon}</span>
                <span class="text-[8px] font-black text-gray-600 uppercase tracking-widest">${e.title}</span>
            </div>
        `).join('');
    }

    window.sendVoiceEffect = async function(url, icon, title) {
        if (state.chatDisabled) return alert("Your chat has been disabled by Admin.");
        if (currentChatId === 'camcash_official') return;

        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        
        const msgData = {
            senderId: myId, 
            user: myName, 
            text: `${icon} ${title}`, 
            type: 'voice_effect',
            mediaUrl: url,
            status: 'sent',
            timestamp: firebase.database.ServerValue.TIMESTAMP
        };

        if(state.replyTo) {
            msgData.replyTo = state.replyTo;
            cancelReply();
        }

        try {
            await db.ref('messages/' + chatId).push(msgData);
            if (currentChatId !== 'global' && currentChatId !== myId) {
                window.sendOneSignalPush(currentChatId, "Magic Voice ✨", `${myName} sent you a voice effect.`, 'messages');
            }
            playSendSound();
            showBigMagicEmoji(icon); 
            playVoiceEffect(url, null); 
        } catch(e) {
            console.error(e);
        }

        document.getElementById('voice-effect-menu').classList.add('hidden');
        scrollToBottom(false);
    };

    let currentPlayingVoice = null;
    let currentPlayingVoiceEl = null;

    // OVERRIDE MAGIC VOICE PLAY TO PREVENT DOUBLE PLAY
    let isVoicePlayingLock = false;
    window.playVoiceEffect = function(url, el) {
        if(!url || isVoicePlayingLock) return;
        isVoicePlayingLock = true;

        if(currentPlayingVoice) {
            currentPlayingVoice.pause();
            if(currentPlayingVoiceEl) currentPlayingVoiceEl.classList.remove('voice-playing-wave');
        }
        currentPlayingVoice = new Audio(url);
        currentPlayingVoiceEl = el;
        
        if(el) el.classList.add('voice-playing-wave');
        
        currentPlayingVoice.onended = () => {
            if(el) el.classList.remove('voice-playing-wave');
            currentPlayingVoice = null;
            currentPlayingVoiceEl = null;
            isVoicePlayingLock = false; // Release lock
        };
        currentPlayingVoice.play().catch(e => {
            console.log("Audio play blocked", e);
            isVoicePlayingLock = false; // Release lock on error
        });

        // Failsafe unlock after 10 seconds just in case onended fails
        setTimeout(() => { isVoicePlayingLock = false; }, 10000);
    };

    let lastMessagesHTML = '';
    function renderMessages(data, isGlobal) {
        const container = document.getElementById('chat-messages');
        
        const targetFriend = state.friends.find(f => f.id === currentChatId);
        const disappearingSetting = targetFriend ? (targetFriend.disappearing || 'off') : 'off';

        let baseHtml = '';
        if (currentChatId !== 'camcash_official' && currentChatId !== 'global') {
            baseHtml += `
            <div class="e2e-label mt-4" onclick="showPolicy('privacy')">
                <i class="fas fa-lock text-yellow-600"></i>
                Messages are end-to-end encrypted. Click to learn more.
            </div>
            `;
        } else if (currentChatId === 'camcash_official') {
            baseHtml += `
            <div class="e2e-label mt-4 !bg-blue-50/80 !border-blue-200 !text-blue-700">
                <i class="fas fa-info-circle"></i>
                Official CamCash Channel.
            </div>
            `;
        } else if (currentChatId === 'global') {
            baseHtml += `
            <div class="e2e-label mt-4 !bg-green-50/80 !border-green-200 !text-green-700">
                <i class="fas fa-globe"></i>
                Public Community Chat. Be respectful.
            </div>
            `;
        }

        if(disappearingSetting !== 'off' && currentChatId !== 'camcash_official' && currentChatId !== 'global') {
            baseHtml += `
            <div id="disappearing-notice" class="text-[9px] bg-purple-100 text-purple-700 border border-purple-200 font-black tracking-widest uppercase py-1 px-3 rounded-full mx-auto my-2 w-max shadow-sm z-10 mb-4">
                <i class="fas fa-stopwatch"></i> Disappearing ${disappearingSetting}
            </div>
            `;
        }

        if(!data) { 
            container.innerHTML = baseHtml + '<div class="text-center py-20 flex flex-col items-center gap-4">' + 
                '<div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-3xl opacity-40 shadow-inner">👋</div>' + 
                '<p class="text-xs font-black text-gray-400 uppercase tracking-widest">Start the conversation</p></div>'; 
            if(targetFriend && state.typingStatuses[targetFriend.id]) showTypingBubble(targetFriend.id);
            return; 
        }
        
        let lastDateStr = '';
        let msgCounter = 0; 
        
        const sortedData = Object.entries(data).sort((a, b) => (a[1].timestamp || 0) - (b[1].timestamp || 0));

        let finalHtmlContent = '';

        for(let i=0; i<sortedData.length; i++) {
            const [msgId, m] = sortedData[i];
            const isMe = m.senderId === myId || m.user === myName;

            if (state.locallyDeletedMessages.has(msgId)) continue;

            const typeClass = isMe ? 'sent' : 'received';
            const alignClass = isMe ? 'items-end sent-wrap' : 'items-start received-wrap';

            let dividerHtml = '';
            if(m.timestamp && m.timestamp > 100000) {
                const currentDateStr = formatDate(m.timestamp);
                if(currentDateStr !== lastDateStr) {
                    dividerHtml = `<div class="text-center my-3 text-[9px] font-black text-gray-500 uppercase tracking-widest bg-gray-100/50 backdrop-blur py-1 px-4 rounded-full mx-auto w-max shadow-sm border border-white/50">${currentDateStr}</div>`;
                    lastDateStr = currentDateStr;
                }
            }

            let adHtml = '';
            if (appConfig.chatConfig && appConfig.chatConfig.messageAdEnabled && appConfig.chatConfig.messageAdHtml) {
                msgCounter++;
                const freq = appConfig.chatConfig.messageAdFrequency || 5;
                if (msgCounter % freq === 0) {
                    const adId = 'chat_ad_' + msgId;
                    adHtml = `
                    <div id="${adId}" class="flex flex-col items-center mb-3 relative w-full px-4 msg-pop">
                        <div class="bg-white rounded-[1.2rem] shadow-sm border border-gray-100 overflow-hidden relative w-full max-w-sm pb-1">
                            <div class="absolute top-2 right-2 z-10 bg-gray-100/80 backdrop-blur-sm rounded-full w-6 h-6 flex items-center justify-center cursor-pointer shadow-sm text-gray-500 hover:text-red-500 active:scale-90 transition" onclick="document.getElementById('${adId}').style.display='none'">
                                <i class="fas fa-times text-[10px]"></i>
                            </div>
                            <div class="text-[8px] bg-gray-50 text-gray-400 text-center font-black py-1 tracking-widest uppercase border-b border-gray-100 mb-1">Sponsored</div>
                            <div class="w-full text-center px-2 pb-1">
                                ${appConfig.chatConfig.messageAdHtml}
                            </div>
                        </div>
                    </div>`;
                }
            }



            const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
            if (m.type === 'image' || m.type === 'audio') {
                if (m.timestamp && m.timestamp > 100000 && (Date.now() - m.timestamp > threeDaysMs) && currentChatId !== 'camcash_official') {
                    const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
                    db.ref(`messages/${chatId}/${msgId}`).remove();
                    continue; 
                }
            }

            if (disappearingSetting === '24h' || disappearingSetting === '7d') {
                 const timeLimit = disappearingSetting === '24h' ? 24*60*60*1000 : 7*24*60*60*1000;
                 if (m.timestamp && m.timestamp > 100000 && (Date.now() - m.timestamp > timeLimit)) continue; 
            }

            if (m.type !== 'snap' && m.type !== 'destruct_image' && targetFriend && targetFriend.disappearing === 'after_seen' && !isMe && currentChatId !== 'camcash_official' && currentChatId !== 'global') {
                 if (!messagesToDeleteOnExit.includes(msgId)) {
                     messagesToDeleteOnExit.push(msgId);
                 }
            }


            const isSelected = selectedMessages.has(msgId) ? 'msg-selected' : '';
            const checkHtml = `<div class="msg-check-box"></div>`;
            const forwardBadge = m.isForwarded ? `<div class="text-[8px] text-gray-500 mb-0.5 flex items-center gap-1 font-bold tracking-widest uppercase"><i class="fas fa-share"></i> Forwarded</div>` : '';
            const editedBadge = m.isEdited ? `<span class="edited-tag">(edited)</span>` : '';
            const pinIcon = m.isPinned ? `<div class="absolute -top-2 -right-2 w-5 h-5 bg-white rounded-full border border-gray-200 shadow-sm flex items-center justify-center z-10"><i class="fas fa-thumbtack text-[8px] text-red-500"></i></div>` : '';
            
            let displaySafeText = (m.text && m.text !== 'undefined') ? formatTextWithInteractiveCards(m.text) : '';

            if (m.type === 'squad_card') {
                let bubbleClass = `chat-bubble ${typeClass}`;
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="${bubbleClass} !bg-white !p-0 overflow-hidden shadow-md border border-purple-100" style="width: 240px;"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         ontouchstart="handleSwipeStart(event)" 
                         ontouchmove="handleSwipeMove(event, '${msgId}', '${m.text}', '${m.user || m.senderName}', ${isMe})"
                         onmousedown="handleSwipeEnd(event)">
                        <div class="h-20 bg-gradient-to-r from-purple-500 to-indigo-600 relative">
                             <div class="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                        </div>
                        <div class="px-4 pb-4 -mt-10 flex flex-col items-center">
                            <div class="w-20 h-20 rounded-full border-4 border-white overflow-hidden shadow-lg bg-gray-100 mb-2">
                                <img src="${m.squadPic}" class="w-full h-full object-cover">
                            </div>
                            <p class="text-[9px] font-black text-purple-600 uppercase tracking-widest mb-1">Squad Invite</p>
                            <p class="font-black text-sm text-gray-800 text-center leading-tight mb-4">${m.squadName}</p>
                            <button onclick="event.stopPropagation(); openChatRoom('${m.squadId}', '${m.squadName}')" class="w-full py-2.5 bg-purple-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Join Squad</button>
                        </div>
                        <div class="px-4 py-2 border-t border-gray-50 flex justify-between items-center">
                            <span class="text-[8px] text-gray-400 font-bold uppercase tracking-tight">${formatTime(m.timestamp)}</span>
                            ${tickHtml}
                        </div>
                        <div class="swipe-hint"><i class="fas fa-reply text-purple-300"></i></div>
                    </div>
                    <div class="reaction-container">${reactionHtml}</div>
                </div>`;
                continue;
            }
            
            if (m.type === 'system_alert') {
                finalHtmlContent += `
                <div class="w-full flex justify-center mb-3">
                    <div class="bg-red-50 text-red-600 px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest border border-red-100 shadow-sm flex items-center gap-2">
                        <i class="fas fa-shield-alt"></i> ${m.text}
                    </div>
                </div>`;
                continue;
            }

            let unlockLabel = '';
            if (m.unlockTime && m.unlockTime <= Date.now()) {
                unlockLabel = `<div class="text-[8px] text-green-600 font-black uppercase tracking-widest bg-green-50 px-2 py-0.5 rounded-md mb-1 w-max border border-green-100 flex items-center gap-1 shadow-sm"><i class="fas fa-lock-open"></i> Unlocked</div>`;
            }

            const isLocked = m.unlockTime && m.unlockTime > Date.now();
            if (isLocked && !isMe) {
                 finalHtmlContent += dividerHtml + adHtml + `
                 <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group msg-pop">
                    <div class="chat-bubble received locked-msg flex flex-col items-center justify-center min-w-[120px] shadow-sm border border-gray-100" data-unlock-time="${m.unlockTime}">
                        <div class="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center mb-2 shadow-inner border border-gray-200">
                            <i class="fas fa-lock text-lg text-gray-400"></i>
                        </div>
                        <span class="text-[8px] font-black uppercase text-gray-400 tracking-widest">Locked Message</span>
                        <span class="font-mono font-black text-base text-[var(--theme-dark-blue)] timer-val mt-0.5">--:--</span>
                    </div>
                 </div>`;
                 continue; 
            }

            let tickHtml = '';
            if(isMe && m.type !== 'snap' && m.type !== 'destruct_image' && currentChatId !== 'global' && currentChatId !== 'camcash_official') {
                if(m.status === 'read' && !isLocked) {
                    const freshData = state.communityUsers.find(u => u.id === currentChatId);
                    const rawPhoto = (freshData && freshData.photoURL) ? freshData.photoURL : (targetFriend ? targetFriend.photoURL : null);
                    const dpSrc = getAvatarUrl(targetFriend ? targetFriend.name : 'User', rawPhoto);
                    tickHtml = `<img src="${dpSrc}" class="w-3 h-3 rounded-full object-cover inline-block ml-1 border border-white/50 shadow-sm bg-gray-100">`;
                }
                else if(m.status === 'delivered') tickHtml = '<i class="fas fa-check-double text-white/80 msg-tick ml-1"></i>';
                else tickHtml = '<i class="fas fa-check text-white/60 msg-tick ml-1"></i>';
            }

            const reactions = m.reactions ? Object.entries(m.reactions) : [];
            const reactionSummary = {};
            reactions.forEach(([uid, emoji]) => {
                reactionSummary[emoji] = (reactionSummary[emoji] || 0) + 1;
            });
            const reactionHtml = Object.entries(reactionSummary).map(([emoji, count]) => `
                <div class="reaction-pill" onclick="handleReactionClick('${msgId}', '${emoji}')">
                    <span>${emoji}</span>
                    ${count > 1 ? `<span class="font-bold text-[8px]">${count}</span>` : ''}
                </div>
            `).join('');

            let replyMediaHtml = '';
            if (m.replyTo) {
                if (m.replyTo.type === 'video') {
                     replyMediaHtml = `<div class="w-8 h-8 rounded bg-black relative flex items-center justify-center ml-auto"><video src="${m.replyTo.mediaUrl}" class="w-full h-full object-cover opacity-50" muted playsinline></video><i class="fas fa-play text-white text-[8px] absolute"></i></div>`;
                } else if (m.replyTo.type === 'image') {
                     replyMediaHtml = `<img src="${m.replyTo.mediaUrl}" class="w-8 h-8 rounded object-cover ml-auto shadow-sm">`;
                }
            }

            const replyHtml = m.replyTo ? `
                <div class="quoted-msg w-full flex justify-between" onclick="scrollToMessage('${m.replyTo.msgId}')">
                    <div class="flex-1 overflow-hidden pr-2">
                        <p class="font-bold text-[9px] tracking-wide">${m.replyTo.user === myName ? 'You' : m.replyTo.user}</p>
                        <p class="truncate text-[10px]">${m.replyTo.text}</p>
                    </div>
                    ${replyMediaHtml}
                </div>
            ` : '';

            const animClass = isMe ? '' : 'msg-pop';
            let globalSenderName = '';
            if(isGlobal && !isMe) {
                 globalSenderName = `<p class="text-[9px] font-black text-green-600 mb-0.5 tracking-wider">${m.user || m.senderName}</p>`;
            }

            if (m.type === 'rapid_fire_challenge') {
                const isCreator = m.senderId === myId;
                const isDone = m.status === 'completed';
                let btn = '';
                if (!isCreator && !isDone) btn = `<button onclick="event.stopPropagation(); openRapidFire('challenge', ${JSON.stringify(m).replace(/"/g, '&quot;')}, '${msgId}')" class="w-full mt-3 py-2.5 bg-red-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95">Accept & Answer</button>`;
                else if (isCreator && isDone) btn = `<button onclick="event.stopPropagation(); openRapidFire('view', ${JSON.stringify(m).replace(/"/g, '&quot;')})" class="w-full mt-3 py-2.5 bg-green-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md flex items-center justify-center gap-2"><i class="fas fa-eye"></i> View Answer</button>`;
                else if (isCreator) btn = `<div class="w-full mt-3 py-2 bg-gray-50 text-gray-400 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center">Waiting for Answer...</div>`;
                else btn = `<div class="w-full mt-3 py-2 bg-gray-50 text-gray-400 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center">Challenge Over</div>`;
                
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group msg-pop ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="chat-bubble !bg-white !p-0 overflow-hidden shadow-lg border border-red-100" style="width: 200px;" 
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()">
                        <div class="p-4 flex flex-col items-center">
                             <div class="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center text-xl mb-3 shadow-inner"><i class="fas fa-bolt"></i></div>
                             <p class="text-xs font-black text-gray-800 tracking-tight">Rapid Fire Challenge</p>
                             <p class="text-[8px] text-gray-400 font-bold uppercase tracking-widest mt-1">10 Questions • 3s Limit</p>
                             ${btn}
                        </div>
                    </div>
                </div>`;
                continue;
            }

            if (m.type === 'game_reaction') {
                // Just play the floating emoji and return empty to not render bubble
                if (Date.now() - m.timestamp < 3000) showGameReaction(m.text);
                continue;
            }
            if (m.type === 'bingo_invite') {
                const isCreator = m.senderId === myId;
                const status = m.status || 'pending';
                const isSenderOnline = isCreator ? true : state.onlineStatuses[m.senderId];
                let actionArea = '';
                if (status === 'pending') {
                    if (!isSenderOnline) {
                        actionArea = `<div class="w-full mt-4 py-2 bg-red-50 text-red-500 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center border border-red-100">CHALLENGE DISBANDED</div>`;
                    } else if (!isCreator) {
                        actionArea = `<button class="w-full mt-4 py-2.5 bg-purple-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Accept & Play</button>`;
                    } else {
                        actionArea = `<button class="w-full mt-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Waiting...</button>`;
                    }
                } else {
                    actionArea = `<button class="w-full mt-4 py-2.5 bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Continue Game</button>`;
                }
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group msg-pop ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="chat-bubble !bg-white !p-0 overflow-hidden shadow-lg border border-purple-100" style="width: 220px;" 
                         data-game-id="${m.gameId}" data-msg-id="${msgId}" data-status="${status}" data-creator="${isCreator}" 
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         onclick="if(isMultiSelectMode) { toggleMessageSelect('${msgId}'); return; } if('${status}'==='pending' && !${isSenderOnline}) return; handleChatTap(event, this, '${msgId}', ${isMe}, 'bingo_invite')">
                        <div class="p-4 flex flex-col items-center">
                             <div class="w-12 h-12 bg-purple-100 text-purple-500 rounded-full flex items-center justify-center text-xl mb-3 shadow-inner">
                                 <i class="fas fa-dice"></i>
                             </div>
                             <p class="text-xs font-black text-gray-800 tracking-tight">Bingo 1-25 Match</p>
                             <p class="text-[8px] text-gray-400 font-bold uppercase tracking-widest mt-1">${status === 'pending' ? (isSenderOnline ? 'Pending Challenge' : 'Invite Expired') : 'Match Active'}</p>
                             ${actionArea}
                        </div>
                    </div>
                </div>`;
                continue;
            }
            if (m.type === 'rps_invite') {
                const isCreator = m.senderId === myId;
                const status = m.status || 'pending';
                const isSenderOnline = isCreator ? true : state.onlineStatuses[m.senderId];
                let actionArea = '';
                if (status === 'pending') {
                    if (!isSenderOnline) {
                        actionArea = `<div class="w-full mt-4 py-2 bg-red-50 text-red-500 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center border border-red-100">CHALLENGE DISBANDED</div>`;
                    } else if (!isCreator) {
                        actionArea = `<button onclick="event.stopPropagation(); acceptRPSChallenge('${msgId}', '${m.gameId}')" class="w-full mt-4 py-2.5 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Accept & Play</button>`;
                    } else {
                        actionArea = `<div class="w-full mt-4 py-2 bg-gray-50 text-gray-400 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center border border-gray-100">Waiting...</div>`;
                    }
                } else if (status === 'active') {
                    actionArea = `<button onclick="event.stopPropagation(); openActiveRPS('${m.gameId}')" class="w-full mt-4 py-2.5 bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Continue Match</button>`;
                }
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group msg-pop ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="chat-bubble !bg-white !p-0 overflow-hidden shadow-lg border border-blue-100" style="width: 220px;"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         onclick="if(isMultiSelectMode) toggleMessageSelect('${msgId}')">
                        <div class="p-4 flex flex-col items-center">
                             <div class="w-12 h-12 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center text-xl mb-3 shadow-inner">
                                 <i class="fas fa-hand-fist"></i>
                             </div>
                             <p class="text-xs font-black text-gray-800 tracking-tight">Rock Paper Scissors</p>
                             <p class="text-[8px] text-gray-400 font-bold uppercase tracking-widest mt-1">${status === 'pending' ? (isSenderOnline ? 'Pending Match' : 'Invite Expired') : 'Match Active'}</p>
                             ${actionArea}
                        </div>
                    </div>
                </div>`;
                continue;
            }
            if (m.type === 'game_invite') {
                const isCreator = m.senderId === myId;
                const status = m.status || 'pending';
                const isSenderOnline = isCreator ? true : state.onlineStatuses[m.senderId];
                let actionArea = '';
                if (status === 'pending') {
                    if (!isSenderOnline) {
                        actionArea = `<div class="w-full mt-4 py-2 bg-red-50 text-red-500 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center border border-red-100">CHALLENGE DISBANDED</div>`;
                    } else if (!isCreator) {
                        actionArea = `<button onclick="event.stopPropagation(); acceptGameChallenge('${msgId}', '${m.gameId}')" class="w-full mt-4 py-2.5 bg-orange-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Accept & Play</button>`;
                    } else {
                        actionArea = `<div class="w-full mt-4 py-2 bg-gray-50 text-gray-400 rounded-xl font-bold text-[9px] uppercase tracking-widest text-center border border-gray-100">Waiting...</div>`;
                    }
                } else if (status === 'active') {
                    actionArea = `<button onclick="event.stopPropagation(); openActiveGame('${m.gameId}')" class="w-full mt-4 py-2.5 bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition">Continue Game</button>`;
                }
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group msg-pop ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="chat-bubble !bg-white !p-0 overflow-hidden shadow-lg border border-orange-100" style="width: 220px;"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         onclick="if(isMultiSelectMode) toggleMessageSelect('${msgId}')">
                        <div class="p-4 flex flex-col items-center">
                             <div class="w-12 h-12 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center text-xl mb-3 shadow-inner">
                                 <i class="fas fa-gamepad"></i>
                             </div>
                             <p class="text-xs font-black text-gray-800 tracking-tight">Tic-Tac-Toe Match</p>
                             <p class="text-[8px] text-gray-400 font-bold uppercase tracking-widest mt-1">${status === 'pending' ? (isSenderOnline ? 'Pending Challenge' : 'Invite Expired') : 'Match Active'}</p>
                             ${actionArea}
                        </div>
                    </div>
                </div>`;
                continue;
            }

            if (m.type === 'poll') {
                const p = m.pollData;
                let totalVotes = 0;
                if(p.options) {
                    p.options.forEach(opt => {
                        if(opt.votes) totalVotes += Object.keys(opt.votes).length;
                    });
                }

                let pollOptionsHtml = '';
                if(p.options) {
                    pollOptionsHtml = p.options.map((opt, idx) => {
                        const votes = opt.votes ? Object.values(opt.votes) : [];
                        const voteCount = votes.length;
                        const percent = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                        const isVotedByMe = opt.votes && opt.votes[myId];
                        
                        const votersFaces = votes.slice(0, 3).map(v => `<img src="${getAvatarUrl(v.name, v.photoURL)}" class="w-4 h-4 rounded-full inline-block">`).join('');
                        
                        return `
                        <div class="relative w-full border ${isVotedByMe ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'} rounded-xl p-3 mb-2 cursor-pointer active:scale-95 transition overflow-hidden" onclick="votePoll('${msgId}', ${idx}, ${p.isMultiple})">
                            <div class="absolute top-0 left-0 bottom-0 bg-green-100/50 transition-all duration-500" style="width: ${percent}%;"></div>
                            <div class="relative z-10 flex justify-between items-center">
                                <span class="text-[11px] font-bold ${isVotedByMe ? 'text-green-700' : 'text-gray-800'}">${opt.text}</span>
                                <div class="flex items-center gap-2">
                                    <div class="flex poll-voter-stack">${votersFaces}</div>
                                    <span class="text-[10px] font-black ${isVotedByMe ? 'text-green-600' : 'text-gray-500'}">${percent}%</span>
                                </div>
                            </div>
                        </div>`;
                    }).join('');
                }

                let bubbleClass = `chat-bubble ${isMe ? 'ml-auto' : 'mr-auto'}`;
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="${bubbleClass} !bg-white/95 !backdrop-blur !border !border-gray-100 !px-4 !py-4 shadow-sm w-[260px]"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         ontouchstart="handleSwipeStart(event)" 
                         ontouchmove="handleSwipeMove(event, '${msgId}', '${p.question}', '${m.user || m.senderName}', ${isMe})"
                         onmousedown="handleSwipeEnd(event)">
                        ${pinIcon}
                        ${globalSenderName}
                        ${forwardBadge}
                        ${replyHtml}
                        <div class="flex items-center gap-2 mb-3">
                            <div class="w-8 h-8 rounded-full bg-green-100 text-green-500 flex items-center justify-center shrink-0"><i class="fas fa-poll"></i></div>
                            <div>
                                <p class="text-xs font-black text-gray-800 leading-tight">${p.question}</p>
                                <p class="text-[8px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">${p.isMultiple ? 'Multiple Answers' : 'Single Answer'} • ${totalVotes} Votes</p>
                            </div>
                        </div>
                        <div class="w-full">
                            ${pollOptionsHtml}
                        </div>
                        <div class="msg-time !text-gray-400 pt-1">${formatTime(m.timestamp)}</div>
                    </div>
                </div>`;
                continue;
            }

            if (m.type === 'voice_effect') {
                let bubbleClass = `chat-bubble ${isMe ? 'ml-auto' : 'mr-auto'}`;
                const icon = m.text.split(' ')[0] || '✨';
                const title = m.text.substring(m.text.indexOf(' ')+1) || 'Magic Effect';
                
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="${bubbleClass} !bg-white/95 !backdrop-blur !text-purple-600 !border !border-purple-100 cursor-pointer !rounded-[1.2rem] !px-4 !py-3 shadow-sm hover:shadow-md" 
                         data-url="${m.mediaUrl}"
                         ontouchend="handleTouchEndWrapper(event, this, '${msgId}', ${isMe}, 'voice_effect')"
                         ontouchstart="handleSwipeStart(event)" 
                         ontouchmove="handleSwipeMove(event, '${msgId}', '${m.text}', '${m.user || m.senderName}', ${isMe})"
                         onmousedown="handleSwipeEnd(event)">
                        ${pinIcon}
                        ${globalSenderName}
                        ${forwardBadge.replace('text-gray-500', 'text-purple-400')}
                        ${replyHtml}
                        <div class="flex items-center gap-3 pr-4">
                            <div class="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-xl border border-purple-100 shadow-inner relative overflow-hidden">
                                <i class="fas fa-play absolute opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 transition duration-300 text-purple-500 text-sm"></i>
                                <span class="group-hover:opacity-0 group-hover:scale-50 transition duration-300 drop-shadow-sm">${icon}</span>
                            </div>
                            <div>
                                <p class="text-xs font-black uppercase tracking-widest text-purple-700 drop-shadow-sm">${title}</p>
                                <p class="text-[8px] text-purple-400 font-bold uppercase tracking-widest mt-0.5"><i class="fas fa-magic"></i> Tap to play</p>
                            </div>
                        </div>
                        <div class="msg-time !text-purple-300">${formatTime(m.timestamp)} ${tickHtml.replace('text-white', 'text-purple-300')}</div>
                        <div class="swipe-hint"><i class="fas fa-reply text-purple-300"></i></div>
                    </div>
                    <div class="reaction-container">${reactionHtml}</div>
                </div>`;
                continue;
            }

            if (m.type === 'snap') {
                const isViewed = m.status === 'viewed';
                const onclickAttr = !isMe ? (isViewed ? `alert('This Cam has expired and cannot be viewed again.');` : `viewSnap('${msgId}', '${m.senderId}', ${m.reward}, '${m.mediaUrl}', ${m.allowSave}, ${m.timestamp})`) : `alert('You cannot view your own sent cams to prevent fraud.');`;

                const camBgClass = isMe ? 'bg-gradient-to-r from-[var(--theme-dark-blue)] to-[#0077ff] text-white' : 'bg-gradient-to-r from-pink-500 to-rose-500 text-white';
                const snapIconHtml = isViewed ? `<i class="fas fa-eye-slash text-white/50 text-xl"></i>` : `<i class="fas fa-camera text-xl"></i>`;

                finalHtmlContent += dividerHtml + adHtml + `
                    <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()">
                        ${checkHtml}
                        <div class="snap-message ${camBgClass} ${isViewed ? 'viewed' : 'shadow-md hover:shadow-lg'}" 
                             data-action="${onclickAttr}"
                             ontouchend="handleTouchEndWrapper(event, this, '${msgId}', ${isMe}, 'snap')"
                             ontouchstart="handleSwipeStart(event)" 
                             ontouchmove="handleSwipeMove(event, '${msgId}', '${m.text}', '${m.user || m.senderName}', ${isMe})"
                             onmousedown="handleSwipeEnd(event)">
                            ${pinIcon}
                            ${globalSenderName.replace('text-green-600', 'text-white/80')}
                            <div class="snap-icon" style="background: rgba(255,255,255,0.2); color: white; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);">
                               ${snapIconHtml}
                            </div>
                            <div class="pr-5 pl-2">
                                ${forwardBadge.replace('text-gray-500', 'text-white/80')}
                                <p class="font-black text-xs uppercase tracking-widest text-white">${isViewed ? 'Cam Deleted' : 'New Cam'}</p>
                                <p class="text-[9px] font-bold text-white/80 uppercase tracking-widest mt-0.5">${isMe ? (isViewed ? 'Opened & Purged' : 'Sent') : (isViewed ? 'Expired Forever' : 'Tap to View')}</p>
                            </div>
                            <div class="msg-time absolute bottom-1 right-3 !text-white/80">${formatTime(m.timestamp)}</div>
                            <div class="swipe-hint"><i class="fas fa-reply text-white/50"></i></div>
                        </div>
                        <div class="reaction-container">${reactionHtml}</div>
                    </div>
                `;
                continue;
            }

            if (m.type === 'destruct_image') {
                const isViewed = m.status === 'viewed';
                if(isViewed && !isMe) {
                    const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
                    db.ref(`messages/${chatId}/${msgId}`).remove();
                    continue;
                }

                let destructHtml = `
                <div class="flex items-center gap-3 bg-[#111] text-white p-2.5 rounded-xl mt-1 w-44 shadow-inner border border-white/10" style="pointer-events: auto;">
                    <div class="w-9 h-9 rounded-lg border border-red-500/50 flex items-center justify-center text-red-500 bg-red-500/10">
                        <i class="fas fa-bomb"></i>
                    </div>
                    <div class="flex-1">
                        <p class="text-[11px] font-black text-white tracking-wide">Photo</p>
                        <p class="text-[8px] text-gray-400 font-bold uppercase tracking-widest">${m.destructTimer}s Timer</p>
                    </div>
                    ${!isMe ? `<button onclick="event.stopPropagation(); viewDestructImage('${msgId}', '${m.mediaUrl}', ${m.destructTimer})" class="bg-red-500 hover:bg-red-600 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg active:scale-90 transition shadow-md">View</button>` : `<span class="text-[9px] text-gray-500 font-bold uppercase tracking-widest pr-2">Sent</span>`}
                </div>`;

                let bubbleClass = `chat-bubble ${typeClass}`;
                finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}"
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()">
                    ${checkHtml}
                    <div class="${bubbleClass}">
                        ${pinIcon}
                        ${globalSenderName}
                        ${forwardBadge}
                        ${destructHtml}
                        <div class="msg-time">${formatTime(m.timestamp)}</div>
                    </div>
                </div>`;
                continue;
            }

            let attachmentHtml = '';
            if(m.type === 'image') {
                attachmentHtml = `
                <div class="flex items-center gap-3 bg-black/5 p-2 rounded-xl mt-1 cursor-pointer hover:bg-black/10 transition" onclick="openChatMediaPreview('${m.mediaUrl}', 'image', '${msgId}')">
                    <div class="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center overflow-hidden shadow-sm border border-black/10">
                        <img src="${m.mediaUrl}" class="w-full h-full object-cover">
                    </div>
                    <div class="flex-1 pr-2">
                        <p class="text-[11px] font-black ${isMe ? 'text-white' : 'text-gray-800'} tracking-wide"><i class="fas fa-image mr-1"></i> ${m.text==='GIF'?'GIF':'Photo'}</p>
                        <p class="text-[8px] ${isMe ? 'text-white/70' : 'text-gray-500'} font-bold uppercase tracking-widest mt-0.5">Tap to view</p>
                    </div>
                </div>`;
            } else if(m.type === 'audio') {
                let plyrEff = m.voiceEffect ? `applyPlaybackEffect(this, '${m.voiceEffect}')` : '';
                attachmentHtml = `<div class="bg-[#111] p-2 rounded-2xl mt-1 shadow-inner flex items-center gap-2"><div class="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white shrink-0"><i class="fas fa-microphone"></i></div><audio src="${m.mediaUrl}" controls class="w-40 h-8 outline-none" onplay="${plyrEff}"></audio></div>`;
            }

            let textClass = 'text-content';
            let bubbleClass = `chat-bubble ${typeClass}`;
            if(m.text === '❤️' || m.text === '💸') {
                bubbleClass = `chat-bubble ${typeClass} heart-animate`;
            }

            let scheduleNotice = '';
            if(isMe && isLocked) {
                 scheduleNotice = `<div class="text-[7px] text-white/80 font-black mb-1 uppercase tracking-widest bg-black/20 px-2 py-0.5 rounded w-max"><i class="fas fa-clock"></i> Unboxing in ${Math.ceil((m.unlockTime - Date.now())/1000)}s</div>`;
            }

            finalHtmlContent += dividerHtml + adHtml + `
                <div class="msg-wrapper flex flex-col ${alignClass} mb-3 relative group ${animClass} ${isSelected}" data-msg-id="${msgId}">
                    ${checkHtml}
                    <div class="${bubbleClass}" 
                         onpointerdown="handleMessagePressStart('${msgId}', ${isMe})"
                         onpointerup="handleMessagePressEnd()"
                         onpointerleave="handleMessagePressEnd()"
                         ontouchend="handleTouchEndWrapper(event, this, '${msgId}', ${isMe}, 'text')"
                         ontouchstart="handleSwipeStart(event)" 
                         ontouchmove="handleSwipeMove(event, '${msgId}', '${m.text}', '${m.user || m.senderName}', ${isMe})"
                         onmousedown="handleSwipeEnd(event)">
                        ${pinIcon}
                        ${globalSenderName}
                        ${scheduleNotice}
                        ${unlockLabel}
                        ${forwardBadge}
                        ${replyHtml}
                        ${attachmentHtml}
                        ${(m.text && m.text !== '📷 Photo' && m.text !== '🎵 Audio' && m.text !== 'GIF' && !m.text.includes('disappearing photo')) ? `<div class="${textClass} break-words">${displaySafeText} ${editedBadge}</div>` : ''}
                        <div class="msg-time pt-2">${formatTime(m.timestamp)} ${tickHtml}</div>
                        <div class="swipe-hint"><i class="fas fa-reply ${isMe ? 'text-blue-300' : 'text-gray-400'}"></i></div>
                    </div>
                    <div class="reaction-container">${reactionHtml}</div>
                </div>`;
        }
        
        const newContent = baseHtml + finalHtmlContent;
        if (newContent === lastMessagesHTML) return;
        lastMessagesHTML = newContent;
        requestAnimationFrame(() => {
            container.innerHTML = newContent;
            const els = container.getElementsByClassName('msg-wrapper');
            for(let i=0; i<els.length; i++) messageObserver.observe(els[i]);
        });

        // Re-append typing bubble if the friend is currently typing
        if (targetFriend && state.typingStatuses[targetFriend.id]) {
            showTypingBubble(targetFriend.id);
        }
    }

    function showEmojiBar(el, msgId, isPinned) {
        const existing = document.querySelector('.emoji-bar-center');
        if(existing) existing.remove();

        const bar = document.createElement('div');
        bar.className = 'emoji-bar-center items-center'; 
        const emojis = ['❤️', '😂', '😮', '😢', '🔥', '👍'];
        
        const pinIcon = isPinned ? 'fas fa-thumbtack-slash' : 'fas fa-thumbtack';
        const pinAction = isPinned ? `unpinMessage('${msgId}'); this.parentElement.remove();` : `pinMessage('${msgId}'); this.parentElement.remove();`;

        bar.innerHTML = emojis.map(e => `<span onclick="toggleReaction('${msgId}', '${e}', event)">${e}</span>`).join('') +
                        `<div class="w-px h-6 bg-gray-200 mx-1"></div>` + 
                        `<span onclick="${pinAction}" class="text-[var(--theme-dark-blue)] hover:scale-110 transition bg-blue-50 w-8 h-8 flex items-center justify-center rounded-full ml-1"><i class="${pinIcon} text-sm"></i></span>`;
        document.body.appendChild(bar); 
        
        const close = (e) => {
            if(!bar.contains(e.target)) {
                bar.remove();
                document.removeEventListener('click', close);
            }
        };
        setTimeout(() => document.addEventListener('click', close), 100);
    }

    window.triggerReplyFromMenu = function(msgId, e) {
        if(e) e.stopPropagation();
        const bar = document.querySelector('.emoji-bar-center');
        if(bar) bar.remove();

        if(!currentChatId) return;
        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        db.ref(`messages/${chatId}/${msgId}`).once('value').then(snap => {
            const m = snap.val();
            if(m) setReplyMode(msgId, m.text || (m.type==='image'?'📷 Photo':'📸 Cam'), m.user || m.senderName, m.type, m.mediaUrl);
        });
    };

    window.toggleReaction = async function(msgId, emoji, event) {
        if(event) event.stopPropagation();
        if(currentChatId === 'camcash_official') return; 
        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        const reactionRef = db.ref(`messages/${chatId}/${msgId}/reactions/${myId}`);
        const snap = await reactionRef.once('value');
        
        if(snap.exists() && snap.val() === emoji) {
            await reactionRef.remove();
        } else {
            await reactionRef.set(emoji);
        }
        
        const bar = document.querySelector('.emoji-bar-center');
        if(bar) bar.remove();
    };

    window.handleReactionClick = function(msgId, emoji) {
        toggleReaction(msgId, emoji);
    };

    let swipeStartX = 0;
    let currentSwipeTarget = null;
    let currentSwipeMsg = null;

    window.handleSwipeStart = function(e) { 
        if(currentChatId === 'camcash_official') return;
        swipeStartX = e.touches[0].clientX; 
        currentSwipeTarget = e.currentTarget;
        currentSwipeTarget.style.transition = 'none'; 
    };
    
    window.handleSwipeMove = function(e, msgId, text, user, isMe) {
        // Disable swipe for polls to avoid glitches
        const msgObj = currentChatDataRaw && currentChatDataRaw[msgId];
        if (msgObj && msgObj.type === 'poll') return;
        if(!swipeStartX || !currentSwipeTarget || currentChatId === 'camcash_official') return;
        const currentX = e.touches[0].clientX;
        const delta = currentX - swipeStartX;
        const limit = 80; 
        const triggerThreshold = 60; 
        
        if (isMe) {
            if (delta < 0) {
                const move = Math.max(delta, -limit);
                currentSwipeTarget.style.transform = `translateX(${move}px)`;
                
                if (move <= -triggerThreshold) {
                    currentSwipeTarget.classList.add('bubble-swiping-left', 'bubble-swiping-active');
                    currentSwipeMsg = { msgId, text, user };
                } else {
                    currentSwipeTarget.classList.remove('bubble-swiping-left', 'bubble-swiping-active');
                    currentSwipeMsg = null;
                }
            }
        } else {
            if (delta > 0) {
                const move = Math.min(delta, limit);
                currentSwipeTarget.style.transform = `translateX(${move}px)`;
                
                if (move >= triggerThreshold) {
                    currentSwipeTarget.classList.add('bubble-swiping-right', 'bubble-swiping-active');
                    currentSwipeMsg = { msgId, text, user };
                } else {
                    currentSwipeTarget.classList.remove('bubble-swiping-right', 'bubble-swiping-active');
                    currentSwipeMsg = null;
                }
            }
        }
    };

    window.handleSwipeEnd = function(e) {
        if(currentSwipeTarget) {
            currentSwipeTarget.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94), background-color 0.2s';
            currentSwipeTarget.style.transform = 'translateX(0px)';
            currentSwipeTarget.classList.remove('bubble-swiping-left', 'bubble-swiping-right', 'bubble-swiping-active');
        }
        if(currentSwipeMsg && currentChatId !== 'camcash_official') {
            triggerReplyFromMenu(currentSwipeMsg.msgId);
            currentSwipeMsg = null;
        }
        swipeStartX = 0;
        currentSwipeTarget = null;
    };

    function setReplyMode(msgId, text, user, type = 'text', mediaUrl = null) {
        if(currentChatId === 'camcash_official') return;
        state.replyTo = { msgId, text, user, type, mediaUrl };
        const replyBar = document.getElementById('chat-reply-bar');
        const replyUser = document.getElementById('reply-user-name');
        const replyTxt = document.getElementById('reply-text-content');
        
        if(replyBar) replyBar.classList.remove('hidden');
        if(replyUser) replyUser.innerText = "Replying to " + (user === myName ? 'Yourself' : user);
        if(replyTxt) replyTxt.innerText = text;
        document.getElementById('msg-input').focus();
        
        const msgContainer = document.querySelector(`.chat-bubble[data-msg-id="${msgId}"]`) || document.querySelector(`.snap-message[data-msg-id="${msgId}"]`);
        if(msgContainer) msgContainer.classList.add('reply-highlight');
    }

    window.cancelReply = function() {
        if(state.replyTo && state.replyTo.msgId) {
             const repliedBubble = document.querySelector(`.chat-bubble[data-msg-id="${state.replyTo.msgId}"]`);
             if(repliedBubble) repliedBubble.classList.remove('reply-highlight');
        }

        state.replyTo = null;
        const replyBar = document.getElementById('chat-reply-bar');
        if(replyBar) replyBar.classList.add('hidden');
    };

    let activeActionMsgId = null;
    let activeActionIsMe = false;
    let longPressTimer;

    window.handleMessagePressStart = function(msgId, isMe) {
        if(isMultiSelectMode || currentChatId === 'camcash_official') return; 
        activeActionMsgId = msgId;
        activeActionIsMe = isMe;
        
        longPressTimer = setTimeout(() => {
            if (navigator.vibrate) navigator.vibrate(50);
            const menu = document.getElementById('message-action-menu');
            menu.style.display = 'flex';
            
            const saveBtn = document.getElementById('action-save-media');
            const editBtn = document.getElementById('action-edit-msg');

            // Find cached message type
            const msg = currentChatDataRaw ? currentChatDataRaw[msgId] : null;
            const isSpecial = msg && ['poll', 'rapid_fire_challenge', 'bingo_invite', 'rps_invite', 'game_invite', 'squad_card'].includes(msg.type);

            if (isSpecial) {
                editBtn.classList.add('hidden');
                saveBtn.classList.add('hidden');
                return;
            }

            const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
            db.ref(`messages/${chatId}/${msgId}`).once('value').then(s => {
                const msgData = s.val();
                if(s.exists() && msgData.mediaUrl && msgData.type !== 'snap' && msgData.type !== 'destruct_image' && msgData.type !== 'voice_effect') {
                    saveBtn.classList.remove('hidden');
                    saveBtn.classList.add('flex');
                } else {
                    saveBtn.classList.add('hidden');
                    saveBtn.classList.remove('flex');
                }

                if(s.exists() && isMe && !msgData.mediaUrl && (Date.now() - msgData.timestamp < 10*60*1000)) {
                    editBtn.classList.remove('hidden');
                    editBtn.classList.add('flex');
                } else {
                    editBtn.classList.add('hidden');
                    editBtn.classList.remove('flex');
                }
            });

        }, 400); 
    };

    window.handleMessagePressEnd = function() {
        clearTimeout(longPressTimer);
    };

    window.closeMessageActions = function() {
        document.getElementById('message-action-menu').style.display = 'none';
        setTimeout(() => {
            if(document.getElementById('message-action-menu').style.display === 'none') {
                activeActionMsgId = null;
            }
        }, 100);
    };

    window.startMultiSelectFromMenu = function() {
        closeMessageActions();
        if(activeActionMsgId) {
            enterMultiSelect(activeActionMsgId);
        }
    };

    let editingMsgId = null;
    
    window.startEditMessage = function() {
        if(!activeActionMsgId) return;
        editingMsgId = activeActionMsgId;
        closeMessageActions();
        
        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        db.ref(`messages/${chatId}/${editingMsgId}`).once('value').then(snap => {
            const m = snap.val();
            if(m && m.text) {
                const input = document.getElementById('msg-input');
                input.value = m.text;
                input.focus();
                toggleSendButton();
                
                const sendBtn = document.getElementById('inline-send-btn');
                sendBtn.innerHTML = '<i class="fas fa-check"></i>';
                sendBtn.onclick = saveEditedMessage;
                
                input.classList.add('bg-yellow-50');
            }
        });
    };

    window.saveEditedMessage = async function() {
        if(!editingMsgId) return;
        const input = document.getElementById('msg-input');
        const newText = input.value.trim();
        
        if(!newText) return alert("Message cannot be empty.");
        
        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        
        await db.ref(`messages/${chatId}/${editingMsgId}`).update({
            text: newText,
            isEdited: true
        });
        
        input.value = '';
        input.classList.remove('bg-yellow-50');
        const sendBtn = document.getElementById('inline-send-btn');
        sendBtn.innerHTML = '<i class="fas fa-paper-plane text-xs relative -left-0.5"></i>';
        sendBtn.onclick = sendMessage;
        toggleSendButton();
        editingMsgId = null;
    };
    
    window.initiateForward = function() {
        if(!activeActionMsgId || !currentChatId) return;
        const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
        
        db.ref(`messages/${chatId}/${activeActionMsgId}`).once('value').then(snap => {
            if(snap.exists()) {
                forwardMsgData = snap.val();
                closeMessageActions();
                openSendSelection(true); 
            }
        });
    };
    


    window.deleteMessageLocally = function() {
        if(!activeActionMsgId) return;
        state.locallyDeletedMessages.add(activeActionMsgId);
        if(currentChatDataRaw) renderMessages(currentChatDataRaw, currentChatId === 'global');
        closeMessageActions();
    };

    let destructViewerTimer = null;
    let destructViewTimeLeft = 0;
    
    window.viewDestructImage = function(msgId, url, timerSeconds) {
        if (!url || url === 'deleted' || url === 'undefined') {
            alert("This image is already deleted.");
            return;
        }

        const viewer = document.getElementById('cam-viewer-modal');
        const img = document.getElementById('cam-viewer-img');
        const timerDisplay = document.getElementById('cam-timer-display');
        const progress = document.getElementById('cam-viewer-progress');
        const closeCross = document.getElementById('cam-close-cross');
        const claimBtn = document.getElementById('cam-claim-btn');

        img.src = url;
        viewer.classList.remove('hidden');
        viewer.classList.add('flex');
        
        document.getElementById('cam-save-btn').classList.add('hidden'); 
        closeCross.classList.add('hidden'); // no manual close until destruct
        claimBtn.classList.add('hidden');
        
        destructViewTimeLeft = parseInt(timerSeconds);
        timerDisplay.innerHTML = `<i class="fas fa-stopwatch"></i> <span>${destructViewTimeLeft}s</span>`;
        timerDisplay.style.opacity = '1';
        
        progress.style.transition = 'none';
        progress.style.width = '100%';
        setTimeout(() => {
            progress.style.transition = `width ${destructViewTimeLeft}s linear`; 
            progress.style.width = '0%';
        }, 50);

        clearInterval(destructViewerTimer);
        destructViewerTimer = setInterval(() => {
            destructViewTimeLeft--;
            timerDisplay.innerHTML = `<i class="fas fa-stopwatch"></i> <span>${destructViewTimeLeft}s</span>`;

            if(destructViewTimeLeft <= 0) {
                clearInterval(destructViewerTimer);
                timerDisplay.innerHTML = `<i class="fas fa-check-circle"></i> <span>Done</span>`;
                completeDestructView(msgId);
            }
        }, 1000);
    };

    async function completeDestructView(msgId) {
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        try {
            await db.ref(`messages/${chatId}/${msgId}`).remove();
        } catch(e) { 
            console.error("Error auto-deleting", e);
        }
        
        const viewer = document.getElementById('cam-viewer-modal');
        viewer.classList.add('hidden');
        viewer.classList.remove('flex');
    }

    // OVERRIDE viewSnap - SIMPLE VIEW (SCRATCH REMOVED)
    window.viewSnap = async function(msgId, senderId, reward, url, allowSave, timestamp) {
        const chatId = myId < senderId ? `${myId}_${senderId}` : `${senderId}_${myId}`; 
        const msgRef = db.ref(`messages/${chatId}/${msgId}`);
        const snap = await msgRef.once('value');
        
        if(snap.val().status === 'viewed') { 
            alert('This Cam has already been viewed and deleted forever.');
            return; 
        }
        
        if (!url || url === 'deleted' || url === 'undefined') {
            alert("This Cam media is corrupted or already deleted.");
            return;
        }

        let finalReward = reward;
        if (timestamp && (Date.now() - timestamp > 24 * 60 * 60 * 1000)) {
            finalReward = 0;
            alert("⚠️ Earning Alert: You opened this cam after 24 hours. The cam will play, but the earning is reduced to ₹0.");
        }

        currentViewingCam = { msgId, senderId, reward: finalReward, url, allowSave, msgRef };
        const viewer = document.getElementById('cam-viewer-modal');
        const img = document.getElementById('cam-viewer-img');
        const timerDisplay = document.getElementById('cam-timer-display');
        const progress = document.getElementById('cam-viewer-progress');
        const saveBtn = document.getElementById('cam-save-btn');
        const claimBtn = document.getElementById('cam-claim-btn');
        const closeCross = document.getElementById('cam-close-cross');
        
        viewer.classList.remove('hidden');
        viewer.classList.add('flex');
        
        if (allowSave) saveBtn.classList.remove('hidden');
        else saveBtn.classList.add('hidden');

        timerDisplay.innerHTML = `<i class="fas fa-eye"></i> <span>Viewing</span>`;
        timerDisplay.style.opacity = '1';
        
        claimBtn.classList.add('hidden');
        closeCross.classList.remove('hidden');
        
        img.src = url;

        progress.style.transition = 'none';
        progress.style.width = '100%';
        
        setTimeout(() => {
            progress.style.transition = `width 5s linear`; 
            progress.style.width = '0%';
        }, 50);

        clearInterval(camViewerTimer);
        camViewerTimer = setTimeout(() => {
            claimBtn.classList.remove('hidden');
            closeCross.classList.add('hidden');
            timerDisplay.innerHTML = `<i class="fas fa-check-circle"></i> <span>Ready</span>`;
        }, 5000);
    };

    window.saveViewingCamToGallery = async function() {
        if(!currentViewingCam || !currentViewingCam.url || currentViewingCam.url === 'deleted') return alert("Cannot save deleted cam.");
        
        const btn = document.getElementById('cam-save-btn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        btn.disabled = true;

        try {
            const now = new Date();
            const fileData = { 
                url: currentViewingCam.url, 
                type: 'image', 
                date: now.toLocaleDateString('en-GB'), 
                time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }), 
                ts: Date.now(), 
                name: 'Saved_Cam_' + Date.now() 
            };
            await db.ref('users/' + myId + '/files').push(fileData);
            alert('Saved to your private Cam Gallery! ☁️');
            btn.classList.add('hidden');
        } catch(e) {
            alert("Error saving: " + e.message);
        } finally {
            btn.innerHTML = '<i class="fas fa-download"></i> Save';
            btn.disabled = false;
        }
    };

    window.completeCamView = async function() {
        if(!currentViewingCam) return;
        const { msgId, senderId, reward, msgRef } = currentViewingCam;
        
        showProcessing('Processing Data...');
        try {
            await msgRef.update({ status: 'viewed', mediaUrl: 'deleted' });
            
            if(reward > 0) {
                await EarningEngine.processReward(senderId, myId, reward);
            }
            
            const targetFriend = state.friends.find(f => f.id === senderId);
            if(targetFriend && targetFriend.disappearing === 'after_seen') {
                if(!messagesToDeleteOnExit.includes(msgId)) {
                    messagesToDeleteOnExit.push(msgId);
                }
            }

            hideProcessing(); 
            
            if (reward > 0) showEarningToast(reward);
            
            setTimeout(() => {
                closeCamViewer(true);
            }, 1000); 
        } catch(e) { 
            hideProcessing(); 
            alert(e.message); 
            closeCamViewer(true);
        }
    };

    window.closeCamViewer = function(isSuccess = false) {
        clearTimeout(camViewerTimer);
        clearInterval(camViewerTimer);
        clearInterval(destructViewerTimer);
        
        const viewer = document.getElementById('cam-viewer-modal');
        viewer.classList.remove('flex');
        viewer.classList.add('hidden');
        document.getElementById('cam-viewer-img').src = ""; 
        document.getElementById('cam-save-btn').classList.add('hidden');
        document.getElementById('cam-claim-btn').classList.add('hidden');
        
        if (!isSuccess && currentViewingCam) {
            console.log("Cam closed without claiming.");
        }
        
        currentViewingCam = null;
    };

    window.toggleScheduleMenu = function(e) {
        if(e) e.stopPropagation();
        const menu = document.getElementById('schedule-menu');
        const isVisible = !menu.classList.contains('hidden');
        closeAllChatPopups();
        if(!isVisible) {
            menu.classList.remove('hidden');
        } else {
            menu.classList.add('hidden');
        }
    };

    window.setScheduleDelay = function(secs) {
        scheduledUnlockDelay = secs;
        const badge = document.getElementById('schedule-badge');
        if(secs > 0) {
            badge.innerText = secs >= 60 ? (secs/60)+'m' : secs+'s';
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
        document.getElementById('schedule-menu').classList.add('hidden');
    };
    
    window.setCustomSchedule = function() {
        const val = prompt("Enter lock timer in seconds (e.g., 10, 60, 300):");
        if (val && !isNaN(val) && parseInt(val) > 0) {
            setScheduleDelay(parseInt(val));
        }
    };

    window.closeChatRoom = function() {
        cancelReply();
        exitMultiSelect();
        
        const input = document.getElementById('msg-input');
        input.value = '';
        input.classList.remove('bg-yellow-50');
        toggleSendButton();
        const sendBtn = document.getElementById('inline-send-btn');
        sendBtn.innerHTML = '<i class="fas fa-paper-plane text-xs relative -left-0.5"></i>';
        sendBtn.onclick = sendMessage;
        editingMsgId = null;
        setScheduleDelay(0);

        if(currentPlayingVoice) {
            currentPlayingVoice.pause();
            currentPlayingVoice = null;
            if(currentPlayingVoiceEl) currentPlayingVoiceEl.classList.remove('voice-playing-wave');
        }

        if (chatPresenceListenerRef) {
            db.ref(chatPresenceListenerRef).off();
            chatPresenceListenerRef = null;
        }

        if(messagesToDeleteOnExit.length > 0 && currentChatId && currentChatId !== 'global' && currentChatId !== 'camcash_official') {
            const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
            messagesToDeleteOnExit.forEach(msgId => {
                db.ref(`messages/${chatId}/${msgId}`).remove();
            });
            messagesToDeleteOnExit = []; 
        }
        
        document.getElementById('chat-room').classList.remove('active-smooth-chat');
        document.getElementById('chat-room').classList.add('hidden'); 
        
        document.getElementById('bottom-nav').style.display = 'flex';
        
        if (currentChatId) {
            if (currentChatId === 'global') {
                if (globalChatRef) globalChatRef.off();
            } else if (currentChatId === 'camcash_official') {
                if (officialChatRef) officialChatRef.off();
            } else {
                const oldChatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`; 
                db.ref('messages/' + oldChatId).off();
            }
        }
        currentChatId = null;
        hideTypingBubble();
        
        if(document.querySelector('#camera').classList.contains('active')) {
            document.getElementById('main-controls-container') ? document.getElementById('main-controls-container').style.display = 'flex' : null;
        }

        history.pushState({screen: 'chats'}, null, '#chats');
    };
    
    window.sendMessage = function() {
        if (state.chatDisabled) return alert("Your chat has been disabled by Admin.");
        if (currentChatId === 'camcash_official') return alert("Only Admin can send messages here.");

        const input = document.getElementById('msg-input');
        const t = input.value; 
        if(!t) return;

        input.disabled = true;

        const msgData = {
            senderId: myId, 
            user: myName, 
            text: t, 
            status: 'sent',
            timestamp: firebase.database.ServerValue.TIMESTAMP
        };

        if (scheduledUnlockDelay > 0) {
            msgData.unlockTime = Date.now() + (scheduledUnlockDelay * 1000);
        }
        
        if(state.replyTo) {
            msgData.replyTo = state.replyTo;
            if(state.replyTo.msgId) {
                const repliedBubble = document.querySelector(`.chat-bubble[data-msg-id="${state.replyTo.msgId}"]`);
                if(repliedBubble) repliedBubble.classList.remove('reply-highlight');
            }
            cancelReply();
        }

        if(currentChatId === 'global') {
            if (!globalChatRef) globalChatRef = db.ref('messages/global');
            globalChatRef.push(msgData); 
        } else {
            const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`; 
            
            db.ref('messages/' + chatId).push(msgData).then(() => {
                if (currentChatId && currentChatId !== myId) {
                    window.sendOneSignalPush(currentChatId, "New Message", `${myName} sent you a message`, 'messages');
                }
            }).catch(err => console.error("Push Error on Message Send:", err));
        }

        playSendSound();
        if(t === '❤️') triggerFullScreenEmoji('heart');
        if(t === '💸') triggerFullScreenEmoji('cash');
        
        input.value = '';
        input.disabled = false;
        input.focus();
        toggleSendButton();
        setScheduleDelay(0);
        
        const picker = document.getElementById('emoji-picker');
        if(!picker.classList.contains('hidden')) picker.classList.add('hidden');
        
        setTimeout(() => {
            scrollToBottom(false);
        }, 50);
    };
    
    function initiateUpgrade(planId) {
        if(state.activePlan !== 'basic') return alert("Aapke paas pehle se ek plan active hai.");
        const p = state.plans.find(x => x.id === planId);
        document.getElementById('plan-confirm-desc').innerText = `Aap ${p.name} kharidne ja rahe hain jiski keemat ₹${p.price} hai.`;
        document.getElementById('btn-confirm-upgrade').onclick = () => processUpgrade(planId);
        document.getElementById('plan-confirm-modal').style.display = 'flex';
    }
    window.initiateUpgrade = initiateUpgrade;

    async function processUpgrade(planId) {
        const p = state.plans.find(x => x.id === planId);
        if(state.balance < p.price) {
            document.getElementById('plan-confirm-modal').style.display = 'none';
            return alert("Insufficient Balance!");
        }
        showProcessing('ACTIVATING PLAN...');
        try {
            const newBal = state.balance - p.price; 
            await userRef.update({ 
               activePlan: planId, 
               balance: newBal, 
               planActivatedAt: Date.now(), 
               planSnaps: 0, 
               planEarnings: 0, 
               snapCount: 0 
            });
            await userRef.child('transactions').push({ title: p.name + ' Activated', amt: p.price, type: 'minus', date: new Date().toLocaleTimeString(), ts: Date.now() });
            document.getElementById('plan-confirm-modal').style.display = 'none'; alert("Plan Activated Successfully! 💎");
        } catch(e) { alert("Error: " + e.message); } finally { hideProcessing(); }
    }
    window.processUpgrade = processUpgrade;

    window.walletAction = function(t) { 
        if(appConfig.modules && !appConfig.modules.wallet) {
            return alert("Wallet services are currently disabled by Admin.");
        }

        if(t === 'Withdraw') { 
            if(appConfig.modules && !appConfig.modules.withdraw) {
                return alert("Withdrawals are currently under maintenance.");
            }
            document.getElementById('withdraw-modal').classList.remove('hidden'); 
            document.getElementById('withdraw-modal').classList.add('flex'); 
        } else if(t === 'Add') { 
            if(appConfig.modules && !appConfig.modules.deposit) {
                return alert("Deposits are currently disabled.");
            }
            document.getElementById('deposit-modal').classList.remove('hidden'); 
            document.getElementById('deposit-modal').classList.add('flex'); 
        } 
    };

    let withdrawVideoBlob = null;
    let withdrawStreamRef = null;
    let withdrawMediaRecorder = null;
    let withdrawRecordedChunks = [];
    let withdrawRecordTimer = null;

    const kycInstructions = [
        "Hold up 3 fingers ✌️ (plus one)",
        "Blink twice and smile 😊",
        "Turn your head left then right ↔️",
        "Say 'CamCash' silently 🗣️",
        "Nod your head yes 👍"
    ];

    window.startWithdrawCamera = async function() {
        const video = document.getElementById('withdraw-video-preview');
        const btnStart = document.getElementById('btn-start-withdraw-cam');
        const btnCapture = document.getElementById('btn-capture-withdraw-selfie');
        const imgRes = document.getElementById('withdraw-video-result');
        const instructionText = document.getElementById('withdraw-instruction');

        imgRes.classList.add('hidden');
        video.classList.remove('hidden');
        btnStart.classList.add('hidden');
        
        instructionText.innerText = "Task: " + kycInstructions[Math.floor(Math.random() * kycInstructions.length)];
        instructionText.classList.remove('hidden');

        try {
            withdrawStreamRef = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
            video.srcObject = withdrawStreamRef;
            btnCapture.classList.remove('hidden');
        } catch(e) {
            alert("Camera permission denied. Cannot proceed with video verification.");
            btnStart.classList.remove('hidden');
            instructionText.classList.add('hidden');
        }
    };

    window.startWithdrawVideoRecording = function() {
        if(!withdrawStreamRef) return alert("Camera not ready.");
        
        const video = document.getElementById('withdraw-video-preview');
        const btnCapture = document.getElementById('btn-capture-withdraw-selfie');
        const timerUI = document.getElementById('withdraw-recording-timer');
        const imgRes = document.getElementById('withdraw-video-result');
        
        btnCapture.classList.add('hidden');
        timerUI.classList.remove('hidden');
        
        withdrawRecordedChunks = [];
        try {
            withdrawMediaRecorder = new MediaRecorder(withdrawStreamRef, { mimeType: 'video/webm' });
        } catch (e) {
            withdrawMediaRecorder = new MediaRecorder(withdrawStreamRef); 
        }

        withdrawMediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) withdrawRecordedChunks.push(e.data);
        };

        withdrawMediaRecorder.onstop = () => {
            withdrawVideoBlob = new Blob(withdrawRecordedChunks, { type: 'video/webm' });
            imgRes.src = URL.createObjectURL(withdrawVideoBlob);
            imgRes.classList.remove('hidden');
            video.classList.add('hidden');
            
            document.getElementById('btn-start-withdraw-cam').classList.remove('hidden');
            document.getElementById('btn-start-withdraw-cam').innerHTML = '<i class="fas fa-redo mr-1"></i> Retake Video';

            if(withdrawStreamRef) {
                withdrawStreamRef.getTracks().forEach(t => t.stop());
                withdrawStreamRef = null;
            }
        };

        withdrawMediaRecorder.start();
        
        let timeLeft = 3;
        timerUI.innerText = `Recording... ${timeLeft}s`;
        
        withdrawRecordTimer = setInterval(() => {
            timeLeft--;
            timerUI.innerText = `Recording... ${timeLeft}s`;
            if(timeLeft <= 0) {
                clearInterval(withdrawRecordTimer);
                timerUI.classList.add('hidden');
                withdrawMediaRecorder.stop();
            }
        }, 1000);
    };

    window.closeWithdrawModal = function() { 
        document.getElementById('withdraw-modal').classList.add('hidden'); 
        withdrawQrFile = null; 
        document.getElementById('withdraw-qr-name').innerText = 'Select QR Image'; 
        
        if(withdrawStreamRef) {
            withdrawStreamRef.getTracks().forEach(t => t.stop());
            withdrawStreamRef = null;
        }
        clearInterval(withdrawRecordTimer);
        document.getElementById('withdraw-recording-timer').classList.add('hidden');
        document.getElementById('withdraw-instruction').classList.add('hidden');
        document.getElementById('withdraw-video-preview').classList.add('hidden');
        document.getElementById('withdraw-video-result').classList.add('hidden');
        document.getElementById('btn-start-withdraw-cam').classList.remove('hidden');
        document.getElementById('btn-start-withdraw-cam').innerHTML = '<i class="fas fa-video mr-1"></i> Open Camera';
        document.getElementById('btn-capture-withdraw-selfie').classList.add('hidden');
        withdrawVideoBlob = null;
    };

    window.closeDepositModal = function() { document.getElementById('deposit-modal').classList.add('hidden'); depositScreenshotFile = null; document.getElementById('screenshot-name').innerText = 'Select Screenshot'; };
    window.handleDepositScreenshot = function(input) { if(input.files && input.files[0]) { depositScreenshotFile = input.files[0]; document.getElementById('screenshot-name').innerText = depositScreenshotFile.name; } };

    let tempSettingsQrFile = null;
    window.handleSetQR = function(input) {
        if(input.files && input.files[0]) {
            tempSettingsQrFile = input.files[0];
            document.getElementById('set-qr-name').innerText = tempSettingsQrFile.name;
        }
    };
    
    window.savePaymentDetails = async function() {
        const upi = document.getElementById('set-upi-id').value.trim();
        if(!upi && !tempSettingsQrFile && !state.qrUrl) return alert("Please provide UPI or QR");
        showProcessing("Saving details...");
        try {
            let qrLink = state.qrUrl || '';
            if(tempSettingsQrFile) qrLink = await uploadToCloudinary(tempSettingsQrFile, 'image');
            await userRef.update({ upiId: upi, qrUrl: qrLink });
            state.upiId = upi; state.qrUrl = qrLink;
            document.getElementById('payment-settings-modal').style.display = 'none';
            alert("Payment details saved successfully!");
        } catch(e) {
            alert(e.message);
        } finally { hideProcessing(); }
    };

    let withdrawQrFile = null;
    window.handleWithdrawQR = function(input) {
        if(input.files && input.files[0]) { 
            withdrawQrFile = input.files[0]; 
            document.getElementById('withdraw-qr-name').innerText = withdrawQrFile.name; 
        } 
    };

    window.submitWithdrawRequest = async function() {
        if (state.joinedAt && (Date.now() - state.joinedAt) < (24 * 60 * 60 * 1000)) {
            return alert("Security: New accounts must wait 24 hours before first withdrawal.");
        }

        if (state.totalSnaps < 5) {
            return alert("Security: You must send at least 5 cams to verify you are a real user.");
        }

        const friendCount = state.friends.filter(f => f.id !== 'global' && f.id !== 'camcash_official').length;
        if (friendCount < 3) {
            return alert("Anti-Fraud Security: Aapke paas kam se kam 3 active friends hone chahiye withdraw karne ke liye. Please add more friends!");
        }

        if(!withdrawVideoBlob) {
            return alert("Security Warning: Live Video Verification is mandatory to prove you are human. Please record the 3-second video action.");
        }

        const amtInput = document.getElementById('withdraw-amt-input');
        const upiInput = document.getElementById('withdraw-upi-input');
        const amt = amtInput.value; 
        let upiId = upiInput ? upiInput.value.trim() : '';

        if(!amt || isNaN(amt) || parseFloat(amt) < (appConfig.minWithdrawal || 300)) return alert(`Min withdrawal ₹${appConfig.minWithdrawal || 300}!`); 
        if(parseFloat(amt) > state.balance) return alert("Insufficient balance!");
        
        if(!upiId && state.upiId) upiId = state.upiId;
        if(!upiId) return alert("Please enter your UPI ID or save it in Payment Settings.");

        const btn = document.getElementById('btn-submit-withdraw'); btn.disabled = true; btn.innerText = "Processing...";
        showProcessing('Submitting Request...');
        try {
            let qrUrl = state.qrUrl || '';
            if (withdrawQrFile) {
                qrUrl = await uploadToCloudinary(withdrawQrFile, 'image');
            }

            const faceUrl = await uploadVideoToFirebase(withdrawVideoBlob); 

            await db.ref('admin_requests/withdrawals').push({ 
                uid: myId, name: myName, amount: parseFloat(amt), 
                upiId: upiId, qrUrl: qrUrl,
                faceVerificationUrl: faceUrl, 
                status: 'pending', timestamp: firebase.database.ServerValue.TIMESTAMP 
            });

            const newBal = state.balance - parseFloat(amt);
            await userRef.update({ balance: newBal });
            await userRef.child('transactions').push({ title: 'Withdrawal Request', amt: parseFloat(amt).toFixed(2), type: 'minus', date: new Date().toLocaleTimeString(), ts: Date.now() });

            showSystemNotification("Withdrawal Requested", "Amount is under processing.", "info");
            closeWithdrawModal();
        } catch(e) { 
            alert("Error submitting: " + e.message); 
        } finally { 
            hideProcessing(); 
            btn.disabled = false; 
            btn.innerHTML = "Submit to Admin"; 
        }
    };

    window.submitDepositRequest = async function() {
        const amt = document.getElementById('deposit-amt-input').value; 
        if(!amt || isNaN(amt) || parseFloat(amt) <= 0) return alert("Sahi amount enter karein!"); 
        if(!depositScreenshotFile) return alert("Screenshot upload karein!");
        
        const btn = document.getElementById('btn-submit-deposit'); btn.disabled = true; btn.innerText = "Uploading..."; showProcessing('Submitting Request...');
        try {
            const screenshotURL = await uploadToCloudinary(depositScreenshotFile, 'image');
            await db.ref('admin_requests/deposits').push({ uid: myId, name: myName, amount: parseFloat(amt), screenshot: screenshotURL, status: 'pending', timestamp: firebase.database.ServerValue.TIMESTAMP });
            showSystemNotification("Request Sent", "Admin will verify and add funds shortly.", "info");
            closeDepositModal();
        } catch(e) { alert("Fail: " + e.message); } finally { hideProcessing(); btn.disabled = false; btn.innerText = "Submit For Approval"; }
    };

    window.logout = function() { 
        alert("Logout is permanently disabled. Your account session is bound to this device for anti-fraud security.");
    };

    window.shareReferral = function() {
        const codeDisp = document.getElementById('referral-code-display');
        const code = codeDisp ? codeDisp.innerText : 'CAM-CASH';
        const link = appConfig.appUrl || "https://camcash.pro";
        const text = `Hey! Join CamCash Pro, share Cams and earn real money instantly. Use my code: *${code}* and start your journey! Download now: ${link}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`);
    };
    
    window.openSearchModal = function() { document.getElementById('search-modal').classList.remove('hidden'); document.getElementById('search-modal').classList.add('flex'); };
    window.closeSearchModal = function() { document.getElementById('search-modal').classList.add('hidden'); document.getElementById('search-modal').classList.remove('flex'); document.getElementById('search-input').value = ''; handleSearch(''); };
    
    window.sendFriendRequest = function(targetId) { 
        db.ref('users/' + targetId + '/requests/' + myId).set({ name: myName, from: myId, photoURL: state.photoURL || null }); 
        const btn = document.getElementById('btn-add-' + targetId);
        if(btn) {
            btn.className = 'px-5 py-2 bg-blue-50 text-blue-400 rounded-full text-[10px] font-black border border-blue-100';
            btn.innerHTML = 'Requested';
            btn.disabled = true;
        }
        window.sendOneSignalPush(targetId, "New Friend Request", `${myName} sent you a friend request!`, 'messages');
    };

    window.openReportModule = function() { showScreen('report-screen'); };
    window.submitReport = async function() {
        const type = document.getElementById('report-type').value;
        const text = document.getElementById('report-text').value.trim();
        if(!text) return alert("Problem describe karein.");
        showProcessing('Sending Report...');
        try {
            await db.ref('admin_requests/user_reports').push({ uid: myId, name: myName, type, text, status: 'pending', ts: firebase.database.ServerValue.TIMESTAMP });
            alert("Report submitted successfully! Humari team jald dekhegi.");
            showScreen('app-settings');
        } catch(e) { alert(e.message); } finally { hideProcessing(); }
    };
    
    window.showPolicy = function(type) {
        const modal = document.getElementById('policy-modal');
        const title = document.getElementById('policy-title');
        const body = document.getElementById('policy-body');
        modal.classList.remove('hidden');
        modal.classList.add('flex');

        if(type === 'privacy') {
            title.innerText = 'Official CamCash Privacy Policy';
            body.innerHTML = appConfig.policyHtml || `
                <div class="space-y-6">
                    <div class="bg-blue-600 text-white p-4 rounded-2xl shadow-lg">
                        <p class="font-black text-base tracking-tight">1. OUR PRIVACY COMMITMENT</p>
                        <p class="text-[11px] font-bold opacity-90 mt-1">CamCash is built on the principle of "Privacy for Earners." Aapka data aur interactions humari highest priority hai. We use advanced secure protocols to ensure your social experience remains private and profitable.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-blue-600 font-black uppercase text-[10px] mb-1">2. ACCOUNT & IDENTITY INFORMATION</h4>
                        <p class="text-xs font-medium text-gray-600">When you register, we collect your username, email, and age (18+ only). You may provide a bio and profile avatar. This data is used only for account identification and to help friends find you. We do not sell this information.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-purple-600 font-black uppercase text-[10px] mb-1">3. CAM & MEDIA ENCRYPTION</h4>
                        <p class="text-xs font-medium text-gray-600">Every "Cam" (photo/video) you share is protected by secure encryption. Once a Cam is viewed, it is permanently deleted from our secure servers. Recipients cannot save or record media unless explicitly allowed by you.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-orange-600 font-black uppercase text-[10px] mb-1">4. CHAT & COMMUNICATION PRIVACY</h4>
                        <p class="text-xs font-medium text-gray-600">All chats, including voice notes, magic voices, polls, and stickers, are transmitted through secure channels. Features like Disappearing Messages and Message Timers give you full control over your digital footprint.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-green-600 font-black uppercase text-[10px] mb-1">5. FINANCIAL DATA & WITHDRAWALS</h4>
                        <p class="text-xs font-medium text-gray-600">To process payments, we securely store your UPI ID and payment QR codes. For withdrawal security, a short live-video verification is required to prevent bot abuse. Transaction history is stored locally and securely synced for your reference only.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-red-600 font-black uppercase text-[10px] mb-1">6. ANTI-FRAUD & DEVICE SECURITY</h4>
                        <p class="text-xs font-medium text-gray-600">We collect unique device identifiers (Fingerprint) and IP addresses to prevent multiple account fraud and unauthorized access. Anti-screenshot technology is active to protect your privacy during sensitive interactions.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-cyan-600 font-black uppercase text-[10px] mb-1">7. ANTI-BOT SCRATCH PROTOCOL</h4>
                        <p class="text-xs font-medium text-gray-600">Our scratch-to-reveal system ensures real human interaction. Earning is only credited when the recipient interacts with the content manually. This ensures a fair economy for all creators.</p>
                    </div>

                    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <h4 class="text-gray-800 font-black uppercase text-[10px] mb-1">8. USER CONTROLS & DELETION</h4>
                        <p class="text-xs font-medium text-gray-600">You have the right to set your profile to private, hide from search, and manage blocked users. You can request permanent account and data deletion at any time through the settings menu.</p>
                    </div>

                    <div class="bg-gray-800 p-4 rounded-xl text-center shadow-inner">
                        <p class="text-[9px] font-black text-white tracking-widest uppercase">VERSION 1.2.2 STABLE | REVISED JANUARY 2025</p>
                        <p class="text-[8px] font-bold text-gray-400 mt-1 uppercase">© CamCash Inc. All Rights Reserved.</p>
                    </div>
                </div>
            `;
        } else if(type === 'about') {
            title.innerText = 'The CamCash Revolution';
            body.innerHTML = appConfig.aboutHtml || `
                <div class="space-y-4">
                    <div class="w-16 h-16 bg-blue-50 text-[var(--theme-dark-blue)] rounded-2xl flex items-center justify-center text-3xl mx-auto shadow-sm mb-4"><i class="fas fa-camera-retro"></i></div>
                    <h3 class="text-xl font-black text-center text-gray-800 tracking-tight">Turn Focus into Fortune</h3>
                    <p class="text-xs font-medium text-gray-600 text-center px-4">CamCash is India's leading social earning engine. We believe every interaction has value. Why just share when you can earn?</p>
                    <div class="grid grid-cols-2 gap-3 mt-6">
                         <div class="p-4 bg-blue-50 border border-blue-100 rounded-2xl text-center"><p class="text-xl font-black text-[var(--theme-dark-blue)]">10K+</p><p class="text-[8px] uppercase font-black text-blue-400 tracking-widest mt-1">Active Earners</p></div>
                         <div class="p-4 bg-green-50 border border-green-100 rounded-2xl text-center"><p class="text-xl font-black text-green-600">₹10L+</p><p class="text-[8px] uppercase font-black text-green-500 tracking-widest mt-1">Paid Out</p></div>
                    </div>
                </div>
            `;
        }
    };

    window.updatePrivacy = function(val) { userRef.update({ isPrivate: val }); };
    window.updateNotificationSetting = function(type, val) { userRef.child('settings/notifications/' + type).set(val); };
    
    function renderNotifications() {
        const reqSection = document.getElementById('notif-req-section');
        const reqList = document.getElementById('notif-request-list');
        const activityList = document.getElementById('notif-activity-list');

        if(state.requests.length > 0) {
            if(reqSection) reqSection.classList.remove('hidden');
            if(reqList) {
                reqList.innerHTML = state.requests.map(r => {
                    const dpSrc = getAvatarUrl(r.name, r.photoURL);
                    return `
                    <div class="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center text-white font-bold shadow-inner bg-gray-100">
                                <img src="${dpSrc}" class="w-full h-full object-cover">
                            </div>
                            <p class="text-sm font-bold cursor-pointer" onclick="openFullProfile('${r.id}')">${r.name}</p>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="respondToRequest('${r.id}', '${r.name}', true)" class="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center shadow-md active:scale-90 transition"><i class="fas fa-check text-[10px]"></i></button>
                            <button onclick="respondToRequest('${r.id}', '${r.name}', false)" class="w-8 h-8 rounded-full bg-red-100 text-red-500 flex items-center justify-center active:scale-90 transition border border-red-200"><i class="fas fa-times text-[10px]"></i></button>
                        </div>
                    </div>
                `;}).join('');
            }
        } else {
            if(reqSection) reqSection.classList.add('hidden');
        }

        if(activityList) {
            if(!state.broadcastNotifs || state.broadcastNotifs.length === 0) {
                 if(state.requests.length === 0) activityList.innerHTML = '<div class="text-center py-10 text-gray-400 text-xs font-bold italic bg-gray-50 rounded-[1.5rem] border border-gray-100">No new activity or broadcasts.</div>';
                 else activityList.innerHTML = '';
            } else {
                 activityList.innerHTML = state.broadcastNotifs.sort((a,b)=>b.ts - a.ts).map(b => `
                     <div class="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 shadow-sm flex items-start gap-3 mb-3">
                         <div class="w-8 h-8 rounded-full bg-[var(--theme-dark-blue)] flex items-center justify-center text-white flex-shrink-0 mt-0.5 shadow-sm"><i class="fas fa-bullhorn text-[10px]"></i></div>
                         <div>
                             <p class="text-sm font-black text-[var(--theme-black)] tracking-tight">${b.title}</p>
                             <p class="text-[11px] text-gray-700 font-medium mt-1 leading-relaxed">${b.msg}</p>
                             <p class="text-[8px] text-gray-400 mt-2 font-bold uppercase tracking-widest">${formatDate(b.ts)} ${formatTime(b.ts)}</p>
                         </div>
                     </div>
                 `).join('');
            }
        }
    }

    window.respondToRequest = async function(targetId, targetName, accept) {
        if(accept) {
            await userRef.child('friends/' + targetId).set({ id: targetId, name: targetName, color: 'bg-green-500', totalEarned: 0, snapsViewed: 0 });
            await db.ref('users/' + targetId + '/friends/' + myId).set({ id: myId, name: myName, color: myColor || 'bg-blue-500', totalEarned: 0, snapsViewed: 0 });
            alert(`${targetName} added successfully! You can chat now.`);
        }
        await userRef.child('requests/' + targetId).remove();
    };

    window.toggleEditProfile = function() { 
        const box = document.getElementById('edit-profile-box'); 
        box.style.display = (box.style.display === 'flex' ? 'none' : 'flex'); 
        document.getElementById('edit-username').value = myName; 
        document.getElementById('edit-bio').value = state.bio || '';

        const preview = document.getElementById('edit-dp-preview');
        const icon = document.getElementById('edit-dp-icon');
        
        const dpSrc = getAvatarUrl(myName, state.photoURL);
        preview.src = dpSrc;
        preview.classList.remove('hidden');
        icon.classList.add('hidden');
    };
    
    window.saveNewProfile = async function() {
        const newU = document.getElementById('edit-username').value.trim(); 
        const newBio = document.getElementById('edit-bio').value.trim();
        if(!newU || (newU === myName && newBio === state.bio)) { toggleEditProfile(); return; } 
        showProcessing('Updating Profile...');
        try {
            if(newU !== myName) {
                const snap = await db.ref('usernames/' + newU).once('value'); 
                if(snap.exists()) throw new Error("Username taken!");
                await db.ref('usernames/' + myName).remove(); 
                await db.ref('usernames/' + newU).set(myId);
            }
            await userRef.update({ name: newU, bio: newBio });
            myName = newU; state.bio = newBio;
            localStorage.setItem('camcash_name', newU); 
            toggleEditProfile(); updateProfileUI();
            showSystemNotification('Success', 'Profile updated successfully!', 'success');
        } catch(e) { alert(e.message); } finally { hideProcessing(); }
    };

    window.handleUpdatePassword = async function() {
        const oldP = document.getElementById('old-pass').value; const newP = document.getElementById('new-pass').value; const confP = document.getElementById('conf-pass').value; if(!oldP || !newP || !confP) return alert("Fill all fields!"); if(newP.length < 6) return alert("Too short!"); if(newP !== confP) return alert("No match!"); showProcessing('Validating...');
        try { const snap = await userRef.once('value'); if(oldP !== snap.val().password) throw new Error("Current incorrect!"); await userRef.update({ password: newP }); alert("Updated!"); showScreen('app-settings'); } catch(e) { alert(e.message); } finally { hideProcessing(); }
    };

    window.requestPasswordHelp = async function() { 
        showProcessing('Sending...');
        try { await db.ref('admin_requests/password_help').push({ uid: myId, name: myName, timestamp: Date.now() }); alert("Request Sent! Admin will check."); } catch(e) { alert("Failed to send request."); } finally { hideProcessing(); }
    };

    function stopCameraResources() {
       if (streamRef) {
          streamRef.getTracks().forEach(track => track.stop());
          streamRef = null;
          document.getElementById('video-preview').srcObject = null;
       }
       isRecording = false;
       const snapBtn = document.getElementById('mainSnapBtn');
       if(snapBtn) snapBtn.classList.remove('recording');
    }

    const PerformanceEngine = {
        isLowEnd: (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory && navigator.deviceMemory <= 2),
        init: function() {
            if(this.isLowEnd) {
                document.body.classList.add('low-perf');
                console.log("Performance Mode Enabled.");
            }
        },
        onScreenChange: function(activeId) {
            document.querySelectorAll('.screen:not(.active) video').forEach(v => { v.pause(); });
            
            if (activeId === 'chats' && state.pendingRender_friends) {
                 renderFriends(); 
                 state.pendingRender_friends = false;
            }
        }
    };
    PerformanceEngine.init();

    function simulateCleanup() {
        console.log("Guardian: Scanning resources safely...");
        setTimeout(() => {
            showEarningToast(0, 'cleaned');
        }, 2000);
    }

    function showBanScreen() {
        const banScreen = document.getElementById('ban-screen');
        if(banScreen) {
            banScreen.style.display = 'flex';
            document.getElementById('mainHeader').style.display = 'none';
            document.getElementById('bottom-nav').style.display = 'none';
            document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        }
    }

    let globalSwipeStartX = 0;
    let globalSwipeStartY = 0;
    const screensOrder = ['chats', 'plans', 'camera', 'wallet', 'profile'];
    
    document.addEventListener('touchstart', function(e) {
        if(document.getElementById('chat-room').classList.contains('active-smooth-chat')) return;
        if(document.getElementById('preview-screen').classList.contains('flex')) return;
        if(document.getElementById('dp-crop-modal').classList.contains('flex')) return;
        if(document.getElementById('onboarding-screen').classList.contains('flex')) return;
        if(document.getElementById('chat-media-preview-modal').classList.contains('flex')) return;

        globalSwipeStartX = e.changedTouches[0].screenX;
        globalSwipeStartY = e.changedTouches[0].screenY;
    }, false);

    document.addEventListener('touchend', function(e) {
        if(document.getElementById('chat-room').classList.contains('active-smooth-chat')) return;
        if(document.getElementById('preview-screen').classList.contains('flex')) return;
        if(document.getElementById('dp-crop-modal').classList.contains('flex')) return;
        if(document.getElementById('onboarding-screen').classList.contains('flex')) return;
        if(document.getElementById('chat-media-preview-modal').classList.contains('flex')) return;

        let globalSwipeEndX = e.changedTouches[0].screenX;
        let globalSwipeEndY = e.changedTouches[0].screenY;
        
        handleGlobalSwipe(globalSwipeStartX, globalSwipeStartY, globalSwipeEndX, globalSwipeEndY);
        
        let now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) { }
        lastTouchEnd = now;
    }, false);

    function handleGlobalSwipe(startX, startY, endX, endY) {
        let deltaX = endX - startX;
        let deltaY = endY - startY;

        // Scroll lock (Prevents vertical scrolling from triggering swipe)
        if(Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 80) {
            
            let currentActive = document.querySelector('.screen.active');
            if(!currentActive) return;
            
            let currentIdx = screensOrder.indexOf(currentActive.id);
            if(currentIdx === -1) return;

            if(deltaX > 0) { // Swipe Right (Go Left)
                if(currentIdx > 0) showScreen(screensOrder[currentIdx - 1]);
            } else { // Swipe Left (Go Right)
                if(currentIdx < screensOrder.length - 1) showScreen(screensOrder[currentIdx + 1]);
            }
        }
    }
    let lastTouchEnd = 0;

    window.handleBack = function() {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            if (confirm("Exit CamCash?")) {
                window.close();
            }
        }
    };

    // Locked Messages / Unboxing Timer Interval Engine
    setInterval(() => {
        const lockedElements = document.querySelectorAll('.locked-msg');
        let needRefresh = false;
        const now = Date.now();
        
        lockedElements.forEach(el => {
            const rawUt = el.getAttribute('data-unlock-time');
            if(!rawUt) return;
            const ut = parseInt(rawUt);
            if(isNaN(ut)) return;
            const left = ut - now;
            if(left <= 0) {
                needRefresh = true;
            } else {
                const s = Math.ceil(left/1000);
                const m = Math.floor(s/60);
                const secs = s % 60;
                const timerEl = el.querySelector('.timer-val');
                if(timerEl) timerEl.innerText = `${m}:${secs < 10 ? '0':''}${secs}`;
            }
        });
        
        if(needRefresh && currentChatDataRaw) {
            renderMessages(currentChatDataRaw, currentChatId === 'global');
            scrollToBottom(false);
        }
    }, 1000);

    // UI UPDATERS
    function updateUI() {
        const balEl = document.getElementById('balance');
        const balWall = document.getElementById('wallet-bal');
        if(balEl) balEl.innerText = parseFloat(state.balance || 0).toFixed(2);
        if(balWall) balWall.innerText = parseFloat(state.balance || 0).toFixed(2);
        renderTxnHistory();
    }
    
    function updateProfileUI() {
        document.getElementById('profile-name').innerText = myName;
        document.getElementById('profile-id').innerText = '@' + myId.split('_')[1];
        document.getElementById('prof-total-earned').innerText = (state.planEarnings || 0).toFixed(2);
        
        const dpSrc = getAvatarUrl(myName, state.photoURL);
        const pc = document.getElementById('profile-img-container');
        if(pc) pc.innerHTML = `<img src="${dpSrc}" class="w-full h-full object-cover">`;
        const navIcon = document.getElementById('nav-profile-icon-container');
        if(navIcon) navIcon.innerHTML = `<img src="${dpSrc}" class="w-full h-full object-cover">`;

        const pBadge = document.getElementById('profile-plan-badge');
        const pName = document.getElementById('profile-plan-name');
        
        if (state.activePlan && state.activePlan !== 'basic' && state.plans) {
            const planDetails = state.plans.find(p => p.id === state.activePlan);
            if (planDetails && pBadge && pName) {
                pBadge.classList.remove('hidden');
                pName.innerText = planDetails.name.toUpperCase();
            }
        } else if (pBadge) {
            pBadge.classList.add('hidden');
        }
    }

    function renderTxnHistory() {
        const list = document.getElementById('txn-history');
        if(!list) return;

        let filtered = state.transactions;
        if(currentTxnFilter === 'credited') {
            filtered = state.transactions.filter(t => t.type === 'plus');
        } else if(currentTxnFilter === 'debited') {
            filtered = state.transactions.filter(t => t.type === 'minus');
        }

        if(!filtered || filtered.length === 0) {
            list.innerHTML = '<div class="text-center py-10 text-gray-400 text-xs italic bg-gray-50 rounded-[1.5rem] border border-gray-100 shadow-sm">No transactions found.</div>';
            const btn = document.getElementById('wallet-view-all-btn');
            if(btn) btn.style.display = 'none';
            return;
        }

        const limit = showAllTxns ? filtered.length : 7;
        const btn = document.getElementById('wallet-view-all-btn');
        if(btn) {
            if(filtered.length <= 7) btn.style.display = 'none';
            else {
                btn.style.display = 'block';
                btn.innerText = showAllTxns ? 'Show Less' : 'View All';
            }
        }

        list.innerHTML = filtered.slice(0, limit).map(t => {
            const isPlus = t.type === 'plus';
            const icon = isPlus ? 'fa-arrow-down' : 'fa-arrow-up';
            const color = isPlus ? 'text-green-500' : 'text-red-500';
            const bg = isPlus ? 'bg-green-50' : 'bg-red-50';
            const border = isPlus ? 'border-green-100' : 'border-red-100';
            
            let dateText = t.date;
            if(t.ts) {
                dateText = formatDate(t.ts) + " at " + formatTime(t.ts);
            }

            return `
            <div class="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl ${bg} ${color} flex items-center justify-center border ${border}"><i class="fas ${icon} text-sm"></i></div>
                    <div>
                        <p class="font-black text-xs text-gray-800 tracking-tight">${t.title}</p>
                        <p class="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">${dateText}</p>
                    </div>
                </div>
                <div class="text-right">
                    <span class="font-black ${color} text-sm font-mono">${isPlus ? '+' : '-'}₹${parseFloat(t.amt).toFixed(2)}</span>
                </div>
            </div>
            `;
        }).join('');
    }

    function renderPlans() {
        const container = document.getElementById('plans-container');
        if(!container) return;
        
        container.innerHTML = state.plans.map(p => {
            const isActive = state.activePlan === p.id;
            let bgClass = "bg-white";
            let btnClass = "btn-primary-theme";
            let badge = '';

            if (p.id === 'gold') {
                badge = `<div class="absolute -top-3 -right-3 bg-gradient-to-r from-yellow-400 to-yellow-600 text-white text-[9px] font-black px-3 py-1 rounded-full shadow-lg border border-white transform rotate-12"><i class="fas fa-fire"></i> POPULAR</div>`;
            } else if (p.id === 'elite_max') {
                badge = `<div class="absolute -top-3 -right-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[9px] font-black px-3 py-1 rounded-full shadow-lg border border-white transform rotate-12"><i class="fas fa-crown"></i> VIP</div>`;
            }

            const restrictionsHtml = p.restrictions ? `<div class="mt-4 pt-3 border-t border-gray-100"><p class="text-[8px] font-black text-red-500 uppercase tracking-widest mb-1"><i class="fas fa-exclamation-triangle"></i> Security Limitations</p><ul class="text-[9px] text-gray-500 font-bold ml-1 space-y-1">${p.restrictions.map(r => `<li>• ${r}</li>`).join('')}</ul></div>` : '';

            let btnText = isActive ? `<i class="fas fa-check-circle"></i> ACTIVE PLAN` : `Buy for ₹${p.price}`;
            if(!isActive && state.balance < p.price) btnText = `Need ₹${p.price} to Buy`;
            
            return `
            <div class="relative ${bgClass} rounded-[2.5rem] p-6 shadow-[0_10px_40px_rgba(0,0,0,0.05)] border border-gray-100 overflow-hidden group hover:shadow-[0_15px_50px_rgba(0,0,0,0.1)] transition-all duration-300">
                ${badge}
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <h3 class="text-2xl font-black text-gray-900 tracking-tight">${p.name}</h3>
                        <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-0.5">${p.desc}</p>
                    </div>
                    ${isActive ? '<div class="w-10 h-10 rounded-full bg-green-100 text-green-500 flex items-center justify-center text-xl shadow-sm"><i class="fas fa-check"></i></div>' : ''}
                </div>
                
                <div class="my-6 grid grid-cols-2 gap-3">
                    <div class="bg-gray-50 p-3 rounded-2xl border border-gray-100">
                        <p class="text-[9px] text-gray-400 font-black uppercase tracking-widest mb-1">Per Cam Earn</p>
                        <p class="text-xl font-black text-green-600 drop-shadow-sm">₹${p.earn.toFixed(2)}</p>
                    </div>
                    <div class="bg-gray-50 p-3 rounded-2xl border border-gray-100">
                        <p class="text-[9px] text-gray-400 font-black uppercase tracking-widest mb-1">Daily Limit</p>
                        <p class="text-xl font-black text-[var(--theme-dark-blue)] drop-shadow-sm">${p.limit} <span class="text-[10px] text-gray-500 font-bold">cams</span></p>
                    </div>
                </div>

                <div class="space-y-2 mb-6">
                    <div class="flex items-center gap-2 text-xs font-bold text-gray-700">
                        <i class="fas fa-check-circle text-[var(--theme-dark-blue)]"></i> Maximum Recovery: ₹${p.maxCap}
                    </div>
                    <div class="flex items-center gap-2 text-xs font-bold text-gray-700">
                        <i class="fas fa-check-circle text-[var(--theme-dark-blue)]"></i> Referral Capacity: ₹${p.refCap}
                    </div>
                    <div class="flex items-center gap-2 text-xs font-bold text-gray-700">
                        <i class="fas fa-check-circle text-[var(--theme-dark-blue)]"></i> ${p.validity} Days Validity
                    </div>
                </div>
                
                ${restrictionsHtml}

                <button class="w-full ${btnClass} ${isActive ? 'opacity-50 cursor-not-allowed bg-green-500 border-none' : 'active:scale-95 shadow-lg'} py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition mt-2" 
                    ${isActive ? 'disabled' : `onclick="initiateUpgrade('${p.id}')"`}>
                    ${btnText}
                </button>
            </div>
            `;
        }).join('');
    }

    function showEarningToast(amount, type = 'earn') {
        if(state.notifications.payment_success === false && type === 'earn') return;

        const toast = document.getElementById('earningToast');
        if(!toast) return;

        if(type === 'cleaned') {
            document.getElementById('toastIcon').innerText = '🛡️';
            document.getElementById('toastMsg').innerText = 'Secured!';
            toast.style.background = '#3b82f6'; 
        } else if (type === 'profile_updated') {
            document.getElementById('toastIcon').innerText = '✅';
            document.getElementById('toastMsg').innerText = 'Avatar Saved!';
            toast.style.background = '#10b981';
        } else {
            document.getElementById('toastIcon').innerText = '💸';
            document.getElementById('toastMsg').innerText = `+ ₹${amount.toFixed(2)} Credited!`;
            toast.style.background = '#10b981'; 
        }
        
        toast.style.display = 'block';
        toast.style.animation = 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        if(navigator.vibrate) navigator.vibrate([100, 50, 100]);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                toast.style.display = 'none';
                toast.style.opacity = '1';
                toast.style.animation = '';
            }, 300);
        }, 3000);
    }

    // --- TIC TAC TOE ENGINE ---
    let activeGameListener = null;
    let currentLocalGameId = null;
    let gameTimerInterval = null;

    window.sendGameInvite = async function() {
        if (!currentChatId || currentChatId.startsWith('group_') || currentChatId === 'global' || currentChatId === 'camcash_official') {
            return alert("You can only play games in personal chats.");
        }

        const gameId = 'game_' + Math.min(myId, currentChatId) + '_' + Math.max(myId, currentChatId) + '_' + Date.now();
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;

        const gameData = {
            p1: myId,
            p2: currentChatId,
            p1_name: myName,
            p2_name: state.friends.find(f=>f.id===currentChatId).name,
            board: Array(9).fill(""),
            turn: myId,
            status: 'pending',
            winner: null,
            lastMoveAt: firebase.database.ServerValue.TIMESTAMP,
            ts: firebase.database.ServerValue.TIMESTAMP
        };

        await db.ref('games/' + gameId).set(gameData);

        await db.ref('messages/' + chatId).push({
            senderId: myId,
            user: myName,
            type: 'game_invite',
            gameId: gameId,
            status: 'pending',
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        window.sendOneSignalPush(currentChatId, "Game Challenge! 🎮", `${myName} challenged you to Tic-Tac-Toe!`, 'messages');
        openActiveGame(gameId);
    };

    window.acceptGameChallenge = async function(msgId, gameId) {
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        await db.ref(`messages/${chatId}/${msgId}`).update({ status: 'active' });
        await db.ref(`games/${gameId}`).update({ status: 'active' });
        openActiveGame(gameId);
    };

    window.openActiveGame = function(gameId) {
        currentLocalGameId = gameId;
        const modal = document.getElementById('game-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.getElementById('game-history-view').classList.add('hidden');
        
        if(activeGameListener) db.ref('games/' + gameId).off();
        clearInterval(gameTimerInterval);

        activeGameListener = db.ref('games/' + gameId).on('value', snap => {
            const game = snap.val();
            if(!game) return closeGameModal();
            renderGameBoard(game);
            startTurnTimer(game);
        });
    };

    function startTurnTimer(game) {
        clearInterval(gameTimerInterval);
        if (game.winner || game.status !== 'active') return;

        gameTimerInterval = setInterval(async () => {
            const now = Date.now();
            const lastMove = game.lastMoveAt || Date.now();
            const elapsed = Math.floor((now - lastMove) / 1000);
            const timeLeft = Math.max(0, 15 - elapsed);

            document.getElementById('game-timer-circle').innerText = timeLeft + 's';

            // If current player didn't move, the observer (other player) declares winner
            if (timeLeft === 0) {
                clearInterval(gameTimerInterval);
                if (game.turn !== myId) {
                    const otherId = (game.turn === game.p1) ? game.p2 : game.p1;
                    await db.ref('games/' + currentLocalGameId).update({
                        winner: otherId,
                        status: 'finished',
                        timeout: true
                    });
                }
            }
        }, 1000);
    }

    function renderGameBoard(game) {
        const inviteView = document.getElementById('game-invite-view');
        const boardView = document.getElementById('game-board-view');
        const statusText = document.getElementById('game-status-text');
        const turnInd = document.getElementById('game-turn-indicator');
        const grid = document.getElementById('game-grid');

        if(game.status === 'pending') {
            inviteView.classList.remove('hidden');
            boardView.classList.add('hidden');
            statusText.innerText = `Waiting for ${game.p2_name} to join...`;
        } else {
            inviteView.classList.add('hidden');
            boardView.classList.remove('hidden');

            const p1Img = document.getElementById('p1-img-game');
            const p2Img = document.getElementById('p2-img-game');
            const oppLabel = document.getElementById('opponent-label-game');
            
            const isP1 = game.p1 === myId;
            const oppId = isP1 ? game.p2 : game.p1;
            const oppName = isP1 ? game.p2_name : game.p1_name;
            
            oppLabel.innerText = `${oppName} (O)`;
            
            const myFriendData = state.friends.find(f => f.id === oppId) || {};
            p1Img.querySelector('img').src = getAvatarUrl(myName, state.photoURL);
            p2Img.querySelector('img').src = getAvatarUrl(oppName, myFriendData.photoURL);

            // Render Cells
            game.board.forEach((val, idx) => {
                const cell = grid.querySelector(`[data-index="${idx}"]`);
                cell.className = 'game-cell h-full flex items-center justify-center';
                if(val === 'X') cell.classList.add('x', 'disabled');
                else if(val === 'O') cell.classList.add('o', 'disabled');
                
                if(game.winner === 'draw') cell.classList.add('disabled');
                else if(game.winner) {
                    cell.classList.add('disabled');
                    const winPatterns = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
                    const win = winPatterns.find(p => game.board[p[0]] && game.board[p[0]] === game.board[p[1]] && game.board[p[0]] === game.board[p[2]]);
                    if(win && win.includes(idx)) cell.classList.add('winner');
                }
            });

            if(game.winner) {
                const isTimeout = game.timeout ? " (TIMEOUT)" : "";
                turnInd.innerText = game.winner === 'draw' ? "IT'S A DRAW! 🤝" : (game.winner === myId ? "🏆 YOU WON!" + isTimeout : "LOSER! 💀" + isTimeout);
                turnInd.className = `px-8 py-3 rounded-full font-black text-[10px] uppercase tracking-[2px] shadow-sm mb-2 ${game.winner === myId ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`;
                document.getElementById('game-timer-circle').innerText = "OVER";
                
                // Result Save & Announce once
                if (!game.announced) {
                    announceGameResult(game);
                }
            } else {
                const isMyTurn = game.turn === myId;
                turnInd.innerText = isMyTurn ? "YOUR TURN (X)" : `WAITING FOR ${oppName}...`;
                turnInd.className = `px-8 py-3 rounded-full font-black text-[10px] uppercase tracking-[2px] shadow-sm mb-2 ${isMyTurn ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`;
            }
        }
    }

    window.handleGameMove = async function(idx) {
        const gameRef = db.ref('games/' + currentLocalGameId);
        const snap = await gameRef.once('value');
        const game = snap.val();

        if(!game || game.status !== 'active' || game.turn !== myId || game.board[idx] !== "" || game.winner) return;

        const newBoard = [...game.board];
        const isP1 = game.p1 === myId;
        newBoard[idx] = isP1 ? 'X' : 'O';

        const winPatterns = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        let winner = null;
        for(let p of winPatterns) {
            if(newBoard[p[0]] && newBoard[p[0]] === newBoard[p[1]] && newBoard[p[0]] === newBoard[p[2]]) {
                winner = myId;
                break;
            }
        }

        if(!winner && !newBoard.includes("")) winner = 'draw';

        await gameRef.update({
            board: newBoard,
            turn: isP1 ? game.p2 : game.p1,
            winner: winner,
            status: winner ? 'finished' : 'active',
            lastMoveAt: firebase.database.ServerValue.TIMESTAMP
        });

        playCustomSound('pop');
    };

    window.closeGameModal = async function() {
        if(currentLocalGameId) {
            const ref = db.ref('games/' + currentLocalGameId);
            const snap = await ref.once('value');
            const g = snap.val();
            if(g && g.status === 'active') {
                await ref.update({ status: 'finished', winner: (g.turn === g.p1 ? g.p2 : g.p1), timeout: true });
            }
            if(activeGameListener) ref.off();
        }
        clearInterval(gameTimerInterval);
        const modal = document.getElementById('game-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        currentLocalGameId = null;
    };

    async function announceGameResult(game) {
        db.ref('games/' + currentLocalGameId).update({ announced: true });
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        let msg = "";
        if (game.winner === 'draw') msg = "🤝 Tic-Tac-Toe match ended in a DRAW!";
        else {
            const winName = (game.winner === game.p1) ? game.p1_name : game.p2_name;
            msg = `🏆 ${winName} WON the Tic-Tac-Toe match! ${game.timeout ? '(By Timeout)' : ''}`;
        }

        // Store Result in user history
        db.ref(`users/${game.p1}/game_history`).push({ opponent: game.p2_name, result: game.winner === 'draw' ? 'Draw' : (game.winner === game.p1 ? 'Won' : 'Lost'), ts: Date.now() });
        db.ref(`users/${game.p2}/game_history`).push({ opponent: game.p1_name, result: game.winner === 'draw' ? 'Draw' : (game.winner === game.p2 ? 'Won' : 'Lost'), ts: Date.now() });

        db.ref('messages/' + chatId).push({
            senderId: 'system',
            user: 'Game Master',
            text: msg,
            type: 'text',
            status: 'sent',
            timestamp: firebase.database.ServerValue.TIMESTAMP,
            winnerPic: state.photoURL || null
        });
    }

    window.toggleGameHistory = function() {
        const historyView = document.getElementById('game-history-view');
        const inviteView = document.getElementById('game-invite-view');
        const boardView = document.getElementById('game-board-view');
        const list = document.getElementById('game-history-list');

        if (historyView.classList.contains('hidden')) {
            historyView.classList.remove('hidden');
            inviteView.classList.add('hidden');
            boardView.classList.add('hidden');
            
            list.innerHTML = '<p class="text-center text-[10px] text-gray-400 italic">Loading History...</p>';
            db.ref(`users/${myId}/game_history`).limitToLast(10).once('value', snap => {
                const data = snap.val();
                if (!data) {
                    list.innerHTML = '<p class="text-center text-[10px] text-gray-400 italic">No games played yet.</p>';
                    return;
                }
                const entries = Object.values(data).reverse();
                list.innerHTML = entries.map(e => `
                    <div class="flex justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                        <div>
                            <p class="text-[11px] font-black text-gray-800">Vs ${e.opponent}</p>
                            <p class="text-[8px] font-bold text-gray-400 uppercase">${formatDate(e.ts)}</p>
                        </div>
                        <span class="text-[10px] font-black ${e.result === 'Won' ? 'text-green-500' : (e.result === 'Lost' ? 'text-red-500' : 'text-gray-500')}">${e.result.toUpperCase()}</span>
                    </div>
                `).join('');
            });
        } else {
            historyView.classList.add('hidden');
            if(currentLocalGameId) {
                db.ref('games/' + currentLocalGameId).once('value').then(snap => {
                   const g = snap.val();
                   if(g && g.status !== 'pending') boardView.classList.remove('hidden');
                   else inviteView.classList.remove('hidden');
                });
            }
        }
    };

window.sendGameEmoji = function(emoji) {
    if(!currentChatId) return;
    const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
    db.ref('messages/' + chatId).push({
        senderId: myId,
        user: myName,
        text: emoji,
        type: 'game_reaction',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
    showGameReaction(emoji);
};

function showGameReaction(emoji) {
    const el = document.createElement('div');
    el.className = 'game-reaction-overlay';
    el.innerText = emoji;
    el.style.left = (Math.random() * 60 + 20) + '%';
    el.style.top = '50%';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
}

// --- BINGO ENGINE ---
let activeBingoListener = null;
let currentBingoId = null;
let myBingoBoard = [];

window.sendBingoInvite = async function() {
    if (!currentChatId || currentChatId.startsWith('group_') || currentChatId === 'global' || currentChatId === 'camcash_official') {
        return alert("Games only available in personal chats.");
    }
    const gameId = 'bingo_' + Date.now();
    const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;

    const gameData = {
        p1: myId, p2: currentChatId, p1_name: myName,
        p2_name: state.friends.find(f=>f.id===currentChatId).name,
        marked: [], turn: myId, status: 'pending', winner: null,
        lastNum: null, ts: firebase.database.ServerValue.TIMESTAMP
    };

    await db.ref('bingo_games/' + gameId).set(gameData);
    await db.ref('messages/' + chatId).push({
        senderId: myId, user: myName, type: 'bingo_invite', gameId: gameId, status: 'pending', timestamp: firebase.database.ServerValue.TIMESTAMP
    });
    window.sendOneSignalPush(currentChatId, "Bingo Match! 🎲", `${myName} challenged you to BINGO!`, 'messages');
    openActiveBingo(gameId);
};

window.acceptBingoChallenge = async function(msgId, gameId) {
    const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
    await db.ref(`messages/${chatId}/${msgId}`).update({ status: 'active' });
    await db.ref(`bingo_games/${gameId}`).update({ status: 'active' });
    openActiveBingo(gameId);
};

window.openActiveBingo = function(gameId) {
    currentBingoId = gameId;
    const modal = document.getElementById('bingo-modal');
    modal.classList.remove('hidden'); modal.classList.add('flex');
    
    // Generate Board if not exists
    if(!localStorage.getItem('bingo_board_' + gameId)) {
        const nums = Array.from({length: 25}, (_, i) => i + 1).sort(() => Math.random() - 0.5);
        myBingoBoard = nums;
        localStorage.setItem('bingo_board_' + gameId, JSON.stringify(nums));
    } else {
        myBingoBoard = JSON.parse(localStorage.getItem('bingo_board_' + gameId));
    }

    if(activeBingoListener) db.ref('bingo_games/' + gameId).off();
    activeBingoListener = db.ref('bingo_games/' + gameId).on('value', snap => {
        const game = snap.val();
        if(!game) return closeBingoModal();
        renderBingoBoard(game);
    });
};

function renderBingoBoard(game) {
    const grid = document.getElementById('bingo-grid');
    const isP1 = game.p1 === myId;
    const oppName = isP1 ? game.p2_name : game.p1_name;
    
    document.getElementById('bingo-opp-name').innerText = oppName;
    const oppData = state.friends.find(f=>f.id===(isP1?game.p2:game.p1)) || {};
    document.getElementById('bingo-opp-img').src = getAvatarUrl(oppName, oppData.photoURL);

    if(game.status === 'pending') {
        document.getElementById('bingo-invite-view').classList.remove('hidden');
        document.getElementById('bingo-game-view').classList.add('hidden');
        return;
    }
    document.getElementById('bingo-invite-view').classList.add('hidden');
    document.getElementById('bingo-game-view').classList.remove('hidden');

    const marked = game.marked || {};
    const markedNums = Object.keys(marked).map(Number);
    
    grid.innerHTML = myBingoBoard.map(n => {
        const markerUid = marked[n];
        const isMarked = !!markerUid;
        const colorClass = isMarked ? (markerUid === myId ? 'marked-me' : 'marked-them') : '';
        const isLast = game.lastNum === n;
        const isDisabled = game.turn !== myId || isMarked || game.winner;
        return `<div class="bingo-cell ${colorClass} ${isLast?'last-marked':''} ${isDisabled ? 'disabled' : ''}" onclick="handleBingoMark(${n})">${n}</div>`;
    }).join('');

    const turnInd = document.getElementById('bingo-turn-indicator');
    if(game.winner) {
        turnInd.innerText = game.winner === myId ? "🏆 YOU WON BINGO!" : "LOSE! 💀";
        turnInd.className = `text-center text-[10px] font-black uppercase tracking-widest py-2.5 rounded-full mb-3 ${game.winner === myId ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`;
    } else {
        turnInd.innerText = game.turn === myId ? "YOUR TURN - PICK A NUMBER" : `WAITING FOR ${oppName}...`;
        turnInd.className = `text-center text-[10px] font-black uppercase tracking-widest py-2.5 rounded-full mb-3 ${game.turn === myId ? 'bg-purple-100 text-purple-600' : 'bg-gray-100 text-gray-400'}`;
    }

    // Bingo Progress Letters
    const score = checkBingoLines(marked);
    const letters = document.getElementById('bingo-win-dots').children;
    for(let i=0; i<5; i++) {
        if(i < score) letters[i].classList.add('bingo-letter-active');
        else letters[i].classList.remove('bingo-letter-active');
    }

    if(score >= 5 && !game.winner) {
        db.ref('bingo_games/' + currentBingoId).update({ winner: myId, status: 'finished' });
    }
}

function checkBingoLines(markedData) {
    const marked = Object.keys(markedData || {}).map(Number);
    let lines = 0;
    const board2D = [];
    for(let i=0; i<5; i++) board2D.push(myBingoBoard.slice(i*5, i*5+5));

    for(let r=0; r<5; r++) if(board2D[r].every(n => marked.includes(n))) lines++;
    for(let c=0; c<5; c++) {
        let win = true;
        for(let r=0; r<5; r++) if(!marked.includes(board2D[r][c])) win = false;
        if(win) lines++;
    }
    if([0,1,2,3,4].every(i => marked.includes(board2D[i][i]))) lines++;
    if([0,1,2,3,4].every(i => marked.includes(board2D[i][4-i]))) lines++;
    return lines;
}

window.handleBingoMark = async function(num) {
    const gameRef = db.ref('bingo_games/' + currentBingoId);
    const snap = await gameRef.once('value');
    const game = snap.val();
    if(!game || game.turn !== myId || game.winner) return;
    
    const newMarked = game.marked || {};
    newMarked[num] = myId; // Track WHO marked it for different colors
    
    await gameRef.update({
        marked: newMarked,
        turn: game.turn === game.p1 ? game.p2 : game.p1,
        lastNum: num,
        lastPicker: myId
    });
    playCustomSound('pop');
};

window.closeBingoModal = async function() {
    if(currentBingoId) {
        const ref = db.ref('bingo_games/' + currentBingoId);
        const snap = await ref.once('value');
        const g = snap.val();
        if(g && g.status === 'active') {
            await ref.update({ status: 'finished', winner: (g.turn === g.p1 ? g.p2 : g.p1) });
        }
        if(activeBingoListener) ref.off();
    }
    document.getElementById('bingo-modal').classList.add('hidden');
    currentBingoId = null;
};

// --- ROCK PAPER SCISSORS ENGINE ---
let activeRPSListener = null;
let currentRPSGameId = null;

window.sendRPSInvite = async function() {
    if (!currentChatId || currentChatId.startsWith('group_') || currentChatId === 'global' || currentChatId === 'camcash_official') {
        return alert("You can only play games in personal chats.");
    }
    const gameId = 'rps_' + Math.min(myId, currentChatId) + '_' + Math.max(myId, currentChatId) + '_' + Date.now();
    const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;

    const gameData = {
        p1: myId, p2: currentChatId, p1_name: myName,
        p2_name: state.friends.find(f=>f.id===currentChatId).name,
        p1_move: null, p2_move: null, status: 'pending', winner: null, ts: firebase.database.ServerValue.TIMESTAMP
    };

    await db.ref('rps_games/' + gameId).set(gameData);
    await db.ref('messages/' + chatId).push({
        senderId: myId, user: myName, type: 'rps_invite', gameId: gameId, status: 'pending', timestamp: firebase.database.ServerValue.TIMESTAMP
    });

    window.sendOneSignalPush(currentChatId, "Game Challenge! ✊", `${myName} challenged you to Rock-Paper-Scissors!`, 'messages');
    openActiveRPS(gameId);
};

window.acceptRPSChallenge = async function(msgId, gameId) {
    const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
    await db.ref(`messages/${chatId}/${msgId}`).update({ status: 'active' });
    await db.ref(`rps_games/${gameId}`).update({ status: 'active' });
    openActiveRPS(gameId);
};

window.openActiveRPS = function(gameId) {
    currentRPSGameId = gameId;
    const modal = document.getElementById('rps-modal');
    modal.classList.remove('hidden'); modal.classList.add('flex');
    if(activeRPSListener) db.ref('rps_games/' + gameId).off();
    activeRPSListener = db.ref('rps_games/' + gameId).on('value', snap => {
        const game = snap.val();
        if(!game) return closeRPSModal();
        renderRPSBoard(game);
    });
};

function renderRPSBoard(game) {
    const invView = document.getElementById('rps-invite-view');
    const gameView = document.getElementById('rps-game-view');
    const resView = document.getElementById('rps-result-view');
    const choices = document.getElementById('rps-choices');
    const turnInd = document.getElementById('rps-turn-indicator');
    
    if(game.status === 'pending') {
        invView.classList.remove('hidden'); gameView.classList.add('hidden');
    } else {
        invView.classList.add('hidden'); gameView.classList.remove('hidden');
        const isP1 = game.p1 === myId;
        const myMove = isP1 ? game.p1_move : game.p2_move;
        const oppMove = isP1 ? game.p2_move : game.p1_move;
        const oppName = isP1 ? game.p2_name : game.p1_name;
        
        document.getElementById('rps-opp-name').innerText = oppName;
        document.getElementById('rps-p1-img').querySelector('img').src = getAvatarUrl(myName, state.photoURL);
        const oppData = state.friends.find(f=>f.id===(isP1?game.p2:game.p1)) || {};
        document.getElementById('rps-p2-img').querySelector('img').src = getAvatarUrl(oppName, oppData.photoURL);

        if (myMove && oppMove) {
            choices.classList.add('hidden'); resView.classList.remove('hidden');
            const icons = { rock: '✊', paper: '✋', scissors: '✌️' };
            document.getElementById('rps-my-choice-disp').innerText = icons[myMove];
            document.getElementById('rps-opp-choice-disp').innerText = icons[oppMove];
            
            let result = "IT'S A DRAW! 🤝";
            if ((myMove==='rock' && oppMove==='scissors') || (myMove==='paper' && oppMove==='rock') || (myMove==='scissors' && oppMove==='paper')) result = "YOU WON! 🏆";
            else if (myMove !== oppMove) result = "YOU LOST! 💀";
            document.getElementById('rps-result-text').innerText = result;
            turnInd.innerText = "GAME OVER";
            turnInd.className = "text-[10px] font-black text-gray-500 uppercase tracking-[2px] bg-gray-100 py-3 rounded-full mb-2";
        } else {
            choices.classList.remove('hidden'); resView.classList.add('hidden');
            turnInd.innerText = myMove ? "WAITING FOR OPPONENT..." : "PICK YOUR HAND!";
            turnInd.className = "text-[10px] font-black text-blue-500 uppercase tracking-[2px] bg-blue-50 py-3 rounded-full mb-2";
        }
    }
}

// --- RAPID FIRE BOT ENGINE ---
const rfQuestions = [
    { q: "Your biggest goal?", a: ["Career 💼", "Family 🏠"] },
    { q: "Nature or City?", a: ["Nature 🌲", "City 🏙️"] },
    { q: "Save or Spend?", a: ["Save 🏦", "Spend 💸"] },
    { q: "Early bird or Night owl?", a: ["Early ☀️", "Late 🌙"] },
    { q: "Logic or Emotion?", a: ["Logic 🧠", "Emotion ❤️"] },
    { q: "Travel alone or group?", a: ["Alone 👤", "Group 👥"] },
    { q: "Morning or Evening?", a: ["Morning 🌅", "Evening 🌆"] },
    { q: "Introvert or Extrovert?", a: ["Introvert 🏠", "Extrovert 🎉"] },
    { q: "Work hard or Work smart?", a: ["Hard 💪", "Smart 💡"] },
    { q: "Truth or Peace?", a: ["Truth ⚖️", "Peace 🕊️"] }
];

let rfCurrentIdx = 0;
let rfTimer = null;
let rfTimeLeft = 30;
let rfAnswers = [];
let rfStartTime = 0;

let rfChallengeData = null;
let currentRFMsgId = null;

window.openRapidFire = function(mode = 'bot', gameData = null, msgId = null) {
    document.getElementById('rapid-fire-modal').classList.remove('hidden');
    document.getElementById('rapid-fire-modal').classList.add('flex');
    
    const intro = document.getElementById('rf-intro-view');
    const game = document.getElementById('rf-game-view');
    const res = document.getElementById('rf-result-view');
    const create = document.getElementById('rf-create-view');
    const view = document.getElementById('rf-view-answers');

    [intro, game, res, create, view].forEach(v => v.classList.add('hidden'));

    if (mode === 'create') {
        create.classList.remove('hidden');
        generateRFCreateUI();
    } else if (mode === 'challenge') {
        intro.classList.remove('hidden');
        rfChallengeData = gameData;
        currentRFMsgId = msgId;
        document.getElementById('btn-rf-start').innerText = "Accept & Play 🔥";
        document.getElementById('rf-intro-text').innerText = "Friend Challenge: Answer 10 questions in 3 seconds each. Are you fast enough?";
    } else if (mode === 'view') {
        view.classList.remove('hidden');
        renderRFAnswers(gameData);
    } else {
        intro.classList.remove('hidden');
        rfChallengeData = null;
        currentRFMsgId = null;
        document.getElementById('btn-rf-start').innerText = "Start Bot Mode 🔥";
        document.getElementById('rf-intro-text').innerText = "Answer 10 fast questions in 30 seconds! Practice for challenges.";
    }
};

window.startRapidFire = function() {
    rfCurrentIdx = 0;
    rfAnswers = [];
    rfTimeLeft = rfChallengeData ? 3 : 30;
    rfStartTime = Date.now();
    document.getElementById('rf-intro-view').classList.add('hidden');
    document.getElementById('rf-game-view').classList.remove('hidden');
    showRFQuestion();
    startRFTimer();
};

function showRFQuestion() {
    const activeQuestions = rfChallengeData ? rfChallengeData.questions : rfQuestions;
    if(rfCurrentIdx >= activeQuestions.length) return endRapidFire();
    
    const q = activeQuestions[rfCurrentIdx];
    document.getElementById('rf-q-count').innerText = `Question ${rfCurrentIdx + 1}/${activeQuestions.length}`;
    document.getElementById('rf-question').innerText = q.q;
    document.getElementById('rf-opt-1').innerText = q.a ? q.a[0] : "Option 1";
    document.getElementById('rf-opt-2').innerText = q.a ? q.a[1] : "Option 2";
    
    if(rfChallengeData) rfTimeLeft = 3; 
}

function startRFTimer() {
    clearInterval(rfTimer);
    const total = rfChallengeData ? 3 : 30;
    rfTimer = setInterval(() => {
        rfTimeLeft -= 0.1;
        const percent = (rfTimeLeft / total) * 100;
        document.getElementById('rf-timer-bar').style.width = percent + '%';
        if(rfTimeLeft <= 0) {
            if (rfChallengeData) {
                rfAnswers.push(`Timed Out ⏰`);
                rfCurrentIdx++;
                if (rfCurrentIdx < rfChallengeData.questions.length) showRFQuestion();
                else endRapidFire();
            } else {
                clearInterval(rfTimer);
                alert("Time's up! You were too slow! 🐌");
                closeRapidFire();
            }
        }
    }, 100);
}

window.handleRFAnswer = function(idx) {
    const activeQuestions = rfChallengeData ? rfChallengeData.questions : rfQuestions;
    const q = activeQuestions[rfCurrentIdx];
    if (rfChallengeData) {
        rfAnswers.push(q.a[idx]);
    } else {
        rfAnswers.push(`- ${q.q} -> ${q.a[idx]}`);
    }
    rfCurrentIdx++;
    if(rfCurrentIdx >= activeQuestions.length) endRapidFire();
    else showRFQuestion();
    playCustomSound('pop');
};

function endRapidFire() {
    clearInterval(rfTimer);
    const timeTaken = ((Date.now() - rfStartTime) / 1000).toFixed(1);
    document.getElementById('rf-game-view').classList.add('hidden');
    document.getElementById('rf-result-view').classList.remove('hidden');
    document.getElementById('rf-result-time').innerText = timeTaken + 's';
}

window.shareRFResult = async function() {
    if (rfChallengeData && currentRFMsgId) {
        const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
        const timeTaken = document.getElementById('rf-result-time').innerText;
        
        await db.ref(`messages/${chatId}/${currentRFMsgId}`).update({
            status: 'completed',
            receiverAnswers: rfAnswers,
            timeTaken: timeTaken
        });
        
        const summaryText = `⚡ Rapid Fire Completed!\nTime: ${timeTaken}\nCheck the challenge bubble above to see full answers.`;
        await db.ref('messages/' + chatId).push({
            senderId: myId,
            user: myName,
            text: summaryText,
            type: 'text',
            status: 'sent',
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        closeRapidFire();
        return;
    }

    const timeTaken = document.getElementById('rf-result-time').innerText;
    const resultText = `🔥 *RAPID FIRE COMPLETED* 🔥\n⚡ Time: ${timeTaken}\n\n${rfAnswers.join('\n')}`;
    
    if (state.chatDisabled) return alert("Chat disabled.");
    const chatId = currentChatId === 'global' ? 'global' : (myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`);
    
    await db.ref('messages/' + chatId).push({
        senderId: myId,
        user: myName,
        text: resultText,
        type: 'text',
        status: 'sent',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
    
    closeRapidFire();
    playSendSound();
};

window.generateRFCreateUI = function() {
    const container = document.getElementById('rf-create-container');
    let html = '';
    const defaults = [
        {q:"Love or Career?", a:["Love","Career"]},
        {q:"Serious or Funny?", a:["Serious","Funny"]},
        {q:"Strict or Chill?", a:["Strict","Chill"]},
        {q:"Past or Future?", a:["Past","Future"]},
        {q:"Money or Fame?", a:["Money","Fame"]},
        {q:"Home or Travel?", a:["Home","Travel"]},
        {q:"Reality or Dreams?", a:["Reality","Dreams"]},
        {q:"Talk or Listen?", a:["Talk","Listen"]},
        {q:"Private or Public?", a:["Private","Public"]},
        {q:"Loyalty or Success?", a:["Loyalty","Success"]}
    ];
    for(let i=1; i<=10; i++) {
        const d = defaults[i-1];
        html += `
        <div class="bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <p class="text-[9px] font-black text-red-500 uppercase mb-2">Question ${i}</p>
            <input type="text" class="rf-q-input w-full p-3 rounded-xl border border-gray-200 text-xs font-bold mb-2" placeholder="Ask something..." value="${d.q}">
            <div class="grid grid-cols-2 gap-2">
                <input type="text" class="rf-o1-input w-full p-2.5 rounded-xl border border-gray-200 text-[10px] font-bold" placeholder="Option 1" value="${d.a[0]}">
                <input type="text" class="rf-o2-input w-full p-2.5 rounded-xl border border-gray-200 text-[10px] font-bold" placeholder="Option 2" value="${d.a[1]}">
            </div>
        </div>`;
    }
    container.innerHTML = html;
};

window.submitRFChallenge = async function() {
    const qInputs = document.querySelectorAll('.rf-q-input');
    const o1Inputs = document.querySelectorAll('.rf-o1-input');
    const o2Inputs = document.querySelectorAll('.rf-o2-input');
    
    let qs = [];
    for(let i=0; i<10; i++) {
        const q = qInputs[i].value.trim();
        const o1 = o1Inputs[i].value.trim();
        const o2 = o2Inputs[i].value.trim();
        if(!q || !o1 || !o2) return alert(`Please fill Question ${i+1} and both options.`);
        qs.push({ q, a: [o1, o2] });
    }

    const chatId = myId < currentChatId ? `${myId}_${currentChatId}` : `${currentChatId}_${myId}`;
    await db.ref('messages/' + chatId).push({
        senderId: myId,
        user: myName,
        type: 'rapid_fire_challenge',
        questions: qs,
        status: 'pending',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });

    alert("Rapid Fire Challenge Sent! ⚡");
    closeRapidFire();
};

window.renderRFAnswers = function(data) {
    const list = document.getElementById('rf-answers-list');
    list.innerHTML = data.questions.map((q, idx) => `
        <div class="p-3 bg-gray-50 rounded-xl border border-gray-100 flex justify-between items-center">
            <div class="flex-1 pr-4">
                <p class="text-[9px] font-black text-gray-400 uppercase tracking-tight">Question ${idx+1}: ${q.q}</p>
                <p class="text-xs font-black text-gray-800 mt-0.5">${data.receiverAnswers[idx]}</p>
            </div>
            <div class="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center text-green-600 text-[10px]">
                <i class="fas fa-check"></i>
            </div>
        </div>
    `).join('');
};

window.closeRapidFire = function() {
    clearInterval(rfTimer);
    document.getElementById('rapid-fire-modal').classList.add('hidden');
    document.getElementById('rapid-fire-modal').classList.remove('flex');
};

window.handleRPSMove = async function(move) {
    const gameRef = db.ref('rps_games/' + currentRPSGameId);
    const snap = await gameRef.once('value');
    const game = snap.val();
    if(!game || game.status !== 'active') return;
    const update = game.p1 === myId ? { p1_move: move } : { p2_move: move };
    await gameRef.update(update);
    playCustomSound('pop');
};

window.closeRPSModal = async function() {
    if(currentRPSGameId) {
        const ref = db.ref('rps_games/' + currentRPSGameId);
        const snap = await ref.once('value');
        const g = snap.val();
        if(g && g.status === 'active' && (!g.p1_move || !g.p2_move)) {
            await ref.update({ status: 'finished' });
        }
        if(activeRPSListener) ref.off();
    }
    document.getElementById('rps-modal').classList.add('hidden');
    document.getElementById('rps-modal').classList.remove('flex');
    currentRPSGameId = null;
};

window.resetRPS = async function() {
    if(!currentRPSGameId) return;
    await db.ref('rps_games/' + currentRPSGameId).update({
        p1_move: null, p2_move: null, winner: null, status: 'active'
    });
};

document.documentElement.style.scrollBehavior = "smooth";