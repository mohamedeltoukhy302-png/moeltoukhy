// Admin.js - Uses global 'sb' from supabase.js

const $ = (selector) => document.querySelector(selector)

// --- Design Services ---
const designForm = $('#designForm')
const designTable = $('#designTable tbody')

if (designForm) {
    designForm.addEventListener('submit', async (e) => {
        e.preventDefault()
        const title = $('#designTitle').value
        const file = $('#designImage').files[0]
        const progress = $('#uploadProgress')

        if (!file) return alert('الرجاء اختيار صورة')
        if (file.size > 10 * 1024 * 1024) return alert('حجم الصورة يجب أن يكون أقل من 10 ميجابايت')

        progress.style.display = 'block'

        // Upload Image
        // Sanitize filename: replace non-ASCII with 'file', keep extension
        const fileExt = file.name.split('.').pop()
        const safeName = Math.random().toString(36).substring(2, 15) + '_' + Date.now() + '.' + fileExt
        const fileName = safeName

        const { data: uploadData, error: uploadError } = await sb.storage
            .from('design-images')
            .upload(fileName, file)

        if (uploadError) {
            progress.style.display = 'none'
            return alert('فشل رفع الصورة: ' + uploadError.message)
        }

        // Get Public URL
        const { data: { publicUrl } } = sb.storage
            .from('design-images')
            .getPublicUrl(fileName)

        // Insert Record
        const { error: dbError } = await sb
            .from('design_services')
            .insert([{ title, image_url: publicUrl }])

        progress.style.display = 'none'

        if (dbError) {
            alert('فشل حفظ البيانات: ' + dbError.message)
        } else {
            alert('تمت الإضافة بنجاح')
            designForm.reset()
            loadDesigns()
        }
    })
}

async function loadDesigns() {
    const { data } = await sb.from('design_services').select('*').order('created_at', { ascending: false })
    if (designTable && data) {
        designTable.innerHTML = data.map(item => `
            <tr>
                <td><img src="${item.image_url}" class="preview-img"></td>
                <td>${item.title}</td>
                <td>
                    <button class="action-btn btn-delete" onclick="deleteItem('design_services', ${item.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('')
    }
}

// --- Video Services ---
const videoForm = $('#videoForm')
const videoTable = $('#videoTable tbody')

if (videoForm) {
    videoForm.addEventListener('submit', async (e) => {
        e.preventDefault()

        const file = $('#videoFile').files[0]
        const urlInput = $('#videoUrl').value

        if (!file && !urlInput) {
            return alert('الرجاء اختيار ملف فيديو أو إدخال رابط الفيديو')
        }

        const data = {
            title: $('#videoTitle').value,
            price_text: $('#videoPrice').value,
            orientation: $('#videoOrientation').value || 'landscape'
        }

        const progress = $('#videoUploadProgress')

        if (file) {
            if (file.size > 1024 * 1024 * 1024) return alert('حجم الفيديو يجب أن يكون أقل من 1 جيجابايت')

            if (progress) {
                progress.style.display = 'block'
                progress.innerText = 'جاري رفع الفيديو... قد يستغرق بعض الوقت بناءً على سرعة الإنترنت.'
            }

            const fileExt = file.name.split('.').pop()
            const safeName = Math.random().toString(36).substring(2, 15) + '_' + Date.now() + '.' + fileExt

            const { data: uploadData, error: uploadError } = await sb.storage
                .from('video-services')
                .upload(safeName, file)

            if (uploadError) {
                if (progress) progress.style.display = 'none'
                return alert('فشل رفع الفيديو: ' + uploadError.message + '\nتأكد من إنشاء Storage Bucket باسم "video-services" في Supabase')
            }

            const { data: { publicUrl } } = sb.storage
                .from('video-services')
                .getPublicUrl(safeName)

            data.video_url = publicUrl;
        } else {
            data.video_url = urlInput;
            if (progress) {
                progress.style.display = 'block'
                progress.innerText = 'جاري الحفظ...'
            }
        }

        let { error } = await sb.from('video_services').insert([data])

        // Fallback: If 'orientation' column is missing, retry without it
        if (error && error.message.includes('orientation')) {
            console.warn('Orientation column missing, retrying without it...');
            delete data.orientation;
            const retry = await sb.from('video_services').insert([data]);
            error = retry.error;
            if (!error) {
                alert('تمت إضافة الفيديو بنجاح! \nتنبيه: لم يتم حفظ "توجيه الفيديو" لأن العمود غير موجود في قاعدة البيانات. يرجى إضافته لتفعيل هذه الميزة.');
            }
        }

        if (progress) progress.style.display = 'none'

        if (error) {
            alert('Error: ' + error.message)
        } else {
            if (data.orientation) alert('تمت الإضافة بنجاح!')
            videoForm.reset()
            loadVideos()
        }
    })
}

async function loadVideos() {
    const { data } = await sb.from('video_services').select('*').order('created_at', { ascending: false })
    if (videoTable && data) {
        videoTable.innerHTML = data.map(item => `
            <tr>
                <td>${item.title}</td>
                <td>${item.price_text || '-'}</td>
                <td><a href="${item.video_url}" target="_blank">رابط</a></td>
                <td>
                    <button class="action-btn btn-delete" onclick="deleteItem('video_services', ${item.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('')
    }
}

// --- Packages ---
const pkgForm = $('#packageForm')
const pkgTable = $('#packageTable tbody')

if (pkgForm) {
    pkgForm.addEventListener('submit', async (e) => {
        e.preventDefault()
        const data = {
            title: $('#pkgTitle').value,
            price: $('#pkgPrice').value,
            details: $('#pkgDetails').value,
            featured: $('#pkgFeatured').checked
        }

        const { error } = await sb.from('packages').insert([data])
        if (error) alert('Error: ' + error.message)
        else {
            alert('تمت الإضافة!')
            pkgForm.reset()
            loadPackages()
        }
    })
}

async function loadPackages() {
    const { data } = await sb.from('packages').select('*').order('created_at', { ascending: false })
    if (pkgTable && data) {
        pkgTable.innerHTML = data.map(item => `
            <tr>
                <td>${item.title}</td>
                <td>${item.price}</td>
                <td>${item.featured ? '✅' : '❌'}</td>
                <td>
                    <button class="action-btn btn-delete" onclick="deleteItem('packages', ${item.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('')
    }
}

// --- Broadcasts ---
const broadcastForm = $('#broadcastForm')
if (broadcastForm) {
    broadcastForm.addEventListener('submit', async (e) => {
        e.preventDefault()
        const message = $('#broadcastMsg').value
        // Deactivate old ones
        await sb.from('broadcasts').update({ active: false }).neq('id', 0)

        // Insert new
        const { error } = await sb.from('broadcasts').insert([{ message, active: true }])

        if (error) alert('فشل الإرسال')
        else {
            alert('تم إرسال العرض للمستخدمين!')
            $('#broadcastMsg').value = ''
        }
    })
}

// Stop Current Broadcast
const stopBroadcastBtn = $('#stopBroadcastBtn')
if (stopBroadcastBtn) {
    stopBroadcastBtn.addEventListener('click', async () => {
        if (!confirm('هل أنت متأكد من إيقاف العرض الحالي وإخفائه من الموقع؟')) return

        const { error } = await sb.from('broadcasts').update({ active: false }).neq('id', 0)

        if (error) {
            alert('فشل الإيقاف: ' + error.message)
        } else {
            alert('تم إيقاف العرض بنجاح!')
        }
    })
}

// --- Orders ---
const ordersTable = $('#ordersTable tbody')
async function loadOrders() {
    const { data } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(20)
    if (ordersTable && data) {
        ordersTable.innerHTML = data.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>${item.phone}</td>
                <td>${item.service_type}</td>
                <td>${new Date(item.created_at).toLocaleDateString('ar-EG')}</td>
            </tr>
        `).join('')
    }
}

// --- Shared Delete ---
window.deleteItem = async (table, id) => {
    if (!confirm('هل أنت متأكد من الحذف؟')) return
    const { error } = await sb.from(table).delete().eq('id', id)
    if (error) alert('فشل الحذف: ' + error.message)
    else {
        // Reload current section
        if (table === 'design_services') loadDesigns()
        if (table === 'video_services') loadVideos()
        if (table === 'packages') loadPackages()
    }
}

// Initial Load
if (window.sb) {
    loadDesigns()
    loadVideos()
    loadPackages()
    loadOrders()
} else {
    // Retry if sb not ready yet (unlikely with synchronous script tags but safe)
    setTimeout(() => {
        if (window.sb) {
            loadDesigns(); loadVideos(); loadPackages(); loadOrders();
        }
    }, 500)
}
