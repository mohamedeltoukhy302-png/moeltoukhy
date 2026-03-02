
// Main.js - No Imports needed, uses global 'sb' from supabase.js

// --- Utility Functions ---
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => document.querySelectorAll(selector)

function showToast(message) {
    const toast = $('#toast')
    if (toast) {
        toast.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`
        toast.classList.add('show')
        setTimeout(() => toast.classList.remove('show'), 3000)
    }
}

// --- Global Logic (Runs everywhere) ---
// Broadcast Listener
const broadcastPopup = $('#broadcastPopup')
const broadcastMessage = $('#broadcastMessage')

if (broadcastPopup) {
    // Wait for sb to be ready if needed, or just assume order of scripts is correct
    if (window.sb) {
        console.log('Initializing Broadcast Listener...');
        window.sb
            .channel('public:broadcasts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, (payload) => {
                console.log('Broadcast Event Received:', payload);
                if (payload.new && payload.new.active && payload.new.message) {
                    broadcastMessage.innerText = payload.new.message;
                    broadcastPopup.style.display = 'block';

                    // Play a notification sound (optional, subtle)
                    // const audio = new Audio('notification.mp3'); audio.play().catch(e=>{});

                    setTimeout(() => {
                        broadcastPopup.style.display = 'none';
                    }, 3000); // 3 Seconds
                }
            })
            .subscribe((status) => {
                console.log('Broadcast Subscription Status:', status);
            });

        // Check for existing active broadcast on load
        async function checkActiveBroadcast() {
            const { data, error } = await window.sb
                .from('broadcasts')
                .select('*')
                .eq('active', true)
                .order('created_at', { ascending: false })
                .limit(1);

            if (data && data.length > 0) {
                const offer = data[0];
                console.log('Found active offer:', offer);
                broadcastMessage.innerText = offer.message;
                broadcastPopup.style.display = 'block';

                setTimeout(() => {
                    broadcastPopup.style.display = 'none';
                }, 3000); // 3 Seconds
            }
        }
        checkActiveBroadcast();
    }
}

// --- Home Page Logic ---
// We handle both DOMContentLoaded and immediate execution for Module support
const initHomeEvents = () => {
    const btn = document.getElementById("orderBtn");
    const modal = document.getElementById("orderModal");
    const closeBtn = document.querySelector(".close-btn");

    if (btn && modal) {
        // Open Modal
        btn.addEventListener("click", () => {
            modal.classList.add("open");
        });

        // Close via Icon
        if (closeBtn) {
            closeBtn.addEventListener("click", () => {
                modal.classList.remove("open");
            });
        }

        // Close via Outside Click
        window.addEventListener("click", (e) => {
            if (e.target === modal) {
                modal.classList.remove("open");
            }
        });
    }

    // Handle Order Form (If exists)
    const orderForm = document.getElementById("orderForm");
    if (orderForm) {
        orderForm.addEventListener('submit', async (e) => {
            e.preventDefault()
            const submitBtn = orderForm.querySelector('button[type="submit"]')
            const originalText = submitBtn.innerText
            submitBtn.innerText = 'جاري الإرسال...'
            submitBtn.disabled = true

            // Safe value retrieval
            const nameEl = $('#name');
            const phoneEl = $('#phone');
            const serviceEl = $('#serviceType');
            const descEl = $('#description');

            const formData = {
                name: nameEl ? nameEl.value : '',
                phone: phoneEl ? phoneEl.value : '',
                service_type: serviceEl ? serviceEl.value : '',
                description: descEl ? descEl.value : ''
            }

            const { error } = await sb
                .from('orders')
                .insert([formData])

            if (error) {
                alert('حدث خطأ أثناء الإرسال: ' + error.message)
            } else {
                showToast('تم استلام طلبك بنجاح!')
                if (modal) modal.classList.remove("open");
                orderForm.reset()
            }

            submitBtn.innerText = originalText
            submitBtn.disabled = false
        })
    }
};

if (document.readyState === 'loading') {
    document.addEventListener("DOMContentLoaded", initHomeEvents);
} else {
    initHomeEvents();
}

// --- Services Page Logic ---
const packagesTrack = $('#packagesTrack') // Changed from Grid to Track
const designGrid = $('#designGrid')
const videoGrid = $('#videoGrid')

if (packagesTrack || designGrid || videoGrid) {

    // Global Data Cache
    let allDesigns = [];
    let allVideos = [];

    // --- Preview Modal Logic ---
    const previewModal = $('#previewModal')
    const previewContent = $('#previewContent')
    const closePreviewBtn = $('#closePreview')

    window.openPreview = (id, type) => {
        let data = null;
        if (type === 'design') {
            data = allDesigns.find(d => d.id == id);
        } else if (type === 'video') {
            data = allVideos.find(v => v.id == id);
        }

        if (!data || !previewModal || !previewContent) return;

        let contentHtml = '';

        if (type === 'design') {
            contentHtml = `
                <img src="${data.image_url}" class="preview-image" style="max-height:60vh; width:auto; border-radius:12px; display:block; margin:0 auto;">
                <div class="preview-details">
                    <h2 style="color:white; margin-bottom:0.5rem;">${data.title}</h2>
                    <a href="https://wa.me/201115945453?text=${encodeURIComponent('أريد طلب هذا التصميم: ' + data.title)}" 
                       target="_blank" class="btn btn-primary" style="font-size:1.1rem; padding:10px 30px;">
                       <i class="fab fa-whatsapp"></i> اطلب الخدمة
                    </a>
                </div>
            `;
        } else if (type === 'video') {
            const isDirectVideo = data.video_url.includes('supabase.co') || data.video_url.match(/\.(mp4|webm|ogg|mov)$/i);
            const mediaTag = isDirectVideo
                ? `<video src="${data.video_url}" controls autoplay playsinline style="width:100%; height:100%; border-radius:12px; max-height: 500px; object-fit: contain;"></video>`
                : `<iframe src="${getEmbedUrl(data.video_url)}" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer" loading="eager" referrerpolicy="no-referrer" allowfullscreen></iframe>`;

            contentHtml = `
                <div class="preview-video preview-${data.orientation || 'landscape'}">
                    ${mediaTag}
                </div>
                <div class="preview-details">
                    <h2 style="color:white; margin:1rem 0;">${data.title}</h2>
                    <h3 style="color:var(--accent-color);">${data.price_text || ''}</h3>
                    <a href="https://wa.me/201115945453?text=${encodeURIComponent('أريد طلب هذا الفيديو: ' + data.title)}" 
                       target="_blank" class="btn btn-primary" style="font-size:1.1rem; padding:10px 30px;">
                       <i class="fab fa-whatsapp"></i> اطلب الخدمة
                    </a>
                </div>
            `;
        }

        previewContent.innerHTML = contentHtml;
        previewModal.classList.add('open');
    }

    // Close Logic
    const closePreview = () => {
        previewModal.classList.remove('open');
        setTimeout(() => {
            previewContent.innerHTML = ''; // Stop video playback
        }, 300); // Wait for fade out animation
    };

    if (closePreviewBtn) closePreviewBtn.onclick = closePreview;

    if (previewModal) {
        previewModal.onclick = (e) => {
            if (e.target === previewModal) closePreview();
        }
    }

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && previewModal && previewModal.classList.contains('open')) {
            closePreview();
        }
    });


    // --- Strict Scoped Event Delegation (Attached ONCE) ---
    // 1. Design Grid Listener
    if (designGrid) {
        designGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.design-card');
            // Ensure we clicked a card AND it is inside this grid
            if (card && designGrid.contains(card)) {
                e.stopPropagation(); // Stop bubbling
                const id = card.dataset.id;
                console.log('Design Click:', id); // Debug
                if (id) openPreview(id, 'design');
            }
        });
    }

    // 2. Video Grid Listener
    if (videoGrid) {
        videoGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.video-card');
            // Ensure we clicked a card AND it is inside this grid
            if (card && videoGrid.contains(card)) {
                e.stopPropagation(); // Stop bubbling
                const id = card.dataset.id;
                console.log('Video Click:', id); // Debug
                if (id) openPreview(id, 'video');
            }
        });
    }

    // --- Fetch and Render ---
    async function fetchAndRender() {
        if (!window.sb) { setTimeout(fetchAndRender, 500); return; }

        // 1. Packages (Slider)
        if (packagesTrack) {
            const { data: packages } = await sb.from('packages').select('*').order('created_at', { ascending: false })
            if (packages) {
                packagesTrack.innerHTML = packages.map(pkg => {
                    const detailsList = (pkg.details || '').split('\n').map(line => `<li>${line}</li>`).join('');
                    return `
                    <div class="package-card ${pkg.featured ? 'featured' : ''}">
                        ${pkg.featured ? '<div style="position:absolute; top:20px; left:-10px; background:var(--accent-color); color:black; padding:5px 15px; font-weight:bold; transform:rotate(-5deg); box-shadow:0 5px 10px rgba(0,0,0,0.2);">الأكثر طلباً</div>' : ''}
                        <h3>${pkg.title}</h3>
                        <h2>${pkg.price}</h2>
                        <ul>${detailsList}</ul>
                        <a href="https://wa.me/201115945453?text=${encodeURIComponent('أريد طلب باقة: ' + pkg.title)}" target="_blank" class="btn btn-primary" style="width:100%; justify-content:center;">طلب الباقة</a>
                    </div>
                `}).join('')

                initSlider(); // Initialize slider logic after render
            }
        }

        // 2. Design Services
        if (designGrid) {
            const { data: designs } = await sb.from('design_services').select('*').order('created_at', { ascending: false })
            if (designs) {
                allDesigns = designs; // Store in global cache
                designGrid.innerHTML = designs.map(item => `
                    <div class="design-card service-card" data-id="${item.id}" data-type="design">
                        <img src="${item.image_url}" alt="${item.title}">
                        <div class="design-overlay">
                            <h3 style="font-size:1.1rem; margin:0;">${item.title}</h3>
                            <button class="btn btn-secondary" style="font-size:0.9rem; padding:8px 16px; width:fit-content">
                                <i class="fas fa-search-plus"></i> عرض التفاصيل
                            </button>
                        </div>
                    </div>
                `).join('')
            }
        }

        // 3. Video Services
        if (videoGrid) {
            const { data: videos } = await sb.from('video_services').select('*').order('created_at', { ascending: false })
            if (videos) {
                allVideos = videos; // Store in global cache
                videoGrid.innerHTML = videos.map(item => {
                    const videoId = getYoutubeId(item.video_url);
                    const driveId = getDriveId(item.video_url);

                    let thumbUrl = 'https://via.placeholder.com/480x270/000000/FFFFFF/?text=Video+Preview';

                    if (videoId) {
                        thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                    } else if (driveId) {
                        // Use Google Drive Thumbnail Endpoint
                        thumbUrl = `https://drive.google.com/thumbnail?id=${driveId}&sz=w640`;
                    }

                    const isDirectVideo = item.video_url.includes('supabase.co') || item.video_url.match(/\.(mp4|webm|ogg|mov)$/i);

                    return `
                    <div class="video-card service-card video-${item.orientation || 'landscape'}" data-id="${item.id}" data-type="video" data-orientation="${item.orientation || 'landscape'}" style="cursor:pointer;">
                        <div class="video-frame" style="position:relative;">
                            <!-- Thumbnail -->
                            ${isDirectVideo ?
                            `<video src="${item.video_url}#t=0.1" style="width:100%; height:100%; object-fit:cover; display:block; opacity:0.9;" preload="metadata" muted playsinline></video>` :
                            `<img src="${thumbUrl}" style="width:100%; height:100%; object-fit:cover; display:block; opacity:0.9;" onerror="this.src='https://via.placeholder.com/480x270/000000/FFFFFF/?text=No+Thumbnail'">`
                        }
                            
                            <!-- Play Icon Overlay -->
                            <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.2);">
                                <div style="width:50px; height:50px; background:rgba(255,255,255,0.2); backdrop-filter:blur(5px); border-radius:50%; display:flex; align-items:center; justify-content:center; border:1px solid rgba(255,255,255,0.5);">
                                    <i class="fas fa-play" style="color:white; font-size:1.2rem; margin-left:3px;"></i>
                                </div>
                            </div>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:0.5rem; flex:1;">
                            <h3 style="margin:0;">${item.title}</h3>
                            <p style="color:var(--accent-color); font-weight:bold;">${item.price_text || ''}</p>
                            <button class="btn btn-secondary" style="margin-top:auto;">
                                <i class="fas fa-play"></i> معاينة الفيديو
                            </button>
                        </div>
                    </div>
                `}).join('')
            }
        }
    }

    fetchAndRender()
}

// --- Slider Logic ---
// --- Slider Logic ---
function initSlider() {
    const wrapper = document.querySelector('.packages-wrapper');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (!wrapper || !prevBtn || !nextBtn) return;

    // RTL: Next (Left Arrow) moves view to Left (negative x)
    // RTL: Prev (Right Arrow) moves view to Right (positive x)

    const cardWidth = 340; // 320px card + 20px gap approx

    // Right Arrow (Prev) -> Go Right
    prevBtn.addEventListener('click', () => {
        wrapper.scrollBy({ left: 340, behavior: 'smooth' });
    });

    // Left Arrow (Next) -> Go Left
    nextBtn.addEventListener('click', () => {
        wrapper.scrollBy({ left: -340, behavior: 'smooth' });
    });

    // Enable Touch Scrolling & Hide Scrollbar
    wrapper.style.overflowX = 'auto';
    wrapper.style.scrollBehavior = 'smooth';

    // Inject style for hiding scrollbar if not exists
    if (!document.getElementById('sliderStyles')) {
        const style = document.createElement('style');
        style.id = 'sliderStyles';
        style.innerHTML = `.packages-wrapper::-webkit-scrollbar { display: none; } .packages-wrapper { -ms-overflow-style: none; scrollbar-width: none; }`;
        document.head.appendChild(style);
    }
}

// --- ID Extractor Helper ---
function getYoutubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

function getDriveId(url) {
    // Matches:
    // /file/d/ID/view
    // /file/d/ID/preview
    // id=ID
    // open?id=ID
    const patterns = [
        /\/file\/d\/([a-zA-Z0-9_-]+)/,
        /id=([a-zA-Z0-9_-]+)/,
        /open\?id=([a-zA-Z0-9_-]+)/
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) return match[1];
    }
    return null;
}

function getEmbedUrl(url) {
    const ytId = getYoutubeId(url);
    if (ytId) {
        // Force HD (vq=hd1080), Autoplay, No Related Videos, Modest Branding, PlaysInline
        return `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1&vq=hd1080`;
    }

    const driveId = getDriveId(url);
    if (driveId) return 'https://drive.google.com/file/d/' + driveId + '/preview';

    return url;
}

// --- Admin Shortcut Logic ---
const initAdminShortcut = () => {
    const trigger = document.getElementById('adminPortalTrigger');
    if (trigger) {
        trigger.addEventListener('click', () => {
            const password = prompt("أدخل كلمة مرور المسؤول:");
            if (password === "01115945453") {
                window.location.href = "admin/dashboard.html";
            } else if (password !== null) {
                alert("كلمة المرور غير صحيحة!");
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', initAdminShortcut);
