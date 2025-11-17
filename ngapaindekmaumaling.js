        // Fungsi untuk membuat bintang
        function createStars() {
            const starsContainer = document.getElementById('stars-container');
            const starCount = 100;
            
            for (let i = 0; i < starCount; i++) {
                const star = document.createElement('div');
                star.classList.add('star');
                
                // Ukuran acak
                const size = Math.random() * 3;
                star.style.width = `${size}px`;
                star.style.height = `${size}px`;
                
                // Posisi acak
                star.style.left = `${Math.random() * 100}vw`;
                star.style.top = `${Math.random() * 100}vh`;
                
                // Animasi dengan delay acak
                star.style.animationDelay = `${Math.random() * 5}s`;
                
                starsContainer.appendChild(star);
            }
        }

        // Daftar proxy yang akan dicoba secara berurutan
        const proxyServers = [
            'https://api.allorigins.win/raw?url=',
            'https://corsproxy.io/?',
            'https://cors-anywhere.herokuapp.com/',
            '' // Tanpa proxy (langsung)
        ];

        // Fungsi untuk mengambil HTML dari URL dengan mencoba berbagai proxy
        async function fetchHTML(url) {
            let lastError = null;
            
            // Coba setiap proxy secara berurutan
            for (const proxy of proxyServers) {
                try {
                    console.log(`Mencoba dengan proxy: ${proxy || 'langsung'}`);
                    
                    const targetUrl = proxy + encodeURIComponent(url);
                    const response = await fetch(targetUrl, {
                        method: 'GET',
                        mode: 'cors',
                        headers: {
                            'Content-Type': 'text/html',
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                        }
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    
                    const html = await response.text();
                    
                    // Periksa apakah respons valid (bukan halaman error proxy)
                    if (html.includes('error') && html.includes('CORS') || 
                        html.includes('Blocked') || 
                        html.length < 100) {
                        throw new Error('Proxy mengembalikan respons error');
                    }
                    
                    return html;
                } catch (error) {
                    lastError = error;
                    console.warn(`Proxy ${proxy} gagal:`, error.message);
                    // Lanjut ke proxy berikutnya
                }
            }
            
            // Jika semua proxy gagal, coba metode iframe sebagai fallback
            try {
                console.log('Mencoba metode iframe sebagai fallback');
                const html = await fetchWithIframe(url);
                return html;
            } catch (iframeError) {
                console.warn('Metode iframe juga gagal:', iframeError.message);
                throw new Error(`Semua metode gagal. Error terakhir: ${lastError ? lastError.message : 'Tidak diketahui'}`);
            }
        }

        // Metode alternatif menggunakan iframe (hanya bekerja untuk situs yang sama origin atau tanpa CORS strict)
        function fetchWithIframe(url) {
            return new Promise((resolve, reject) => {
                const iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                iframe.src = url;
                
                iframe.onload = function() {
                    try {
                        // Hanya akan bekerja jika iframe dapat diakses (same-origin)
                        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                        const html = iframeDoc.documentElement.outerHTML;
                        document.body.removeChild(iframe);
                        resolve(html);
                    } catch (error) {
                        document.body.removeChild(iframe);
                        reject(new Error('Tidak dapat mengakses konten iframe karena kebijakan CORS'));
                    }
                };
                
                iframe.onerror = function() {
                    document.body.removeChild(iframe);
                    reject(new Error('Gagal memuat iframe'));
                };
                
                document.body.appendChild(iframe);
                
                // Timeout setelah 10 detik
                setTimeout(() => {
                    if (iframe.parentNode) {
                        document.body.removeChild(iframe);
                        reject(new Error('Timeout saat memuat iframe'));
                    }
                }, 10000);
            });
        }

        // Fungsi untuk menyalin teks ke clipboard
        function copyToClipboard(text) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
        }

        // Event listener saat halaman dimuat
        document.addEventListener('DOMContentLoaded', function() {
            createStars();
            
            const form = document.getElementById('urlForm');
            const loading = document.getElementById('loading');
            const resultSection = document.getElementById('resultSection');
            const codeContent = document.getElementById('codeContent');
            const copyBtn = document.getElementById('copyBtn');
            
            form.addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const urlInput = document.getElementById('websiteUrl');
                const url = urlInput.value.trim();
                
                if (!url) {
                    alert('Masukkan URL yang valid');
                    return;
                }
                
                // Pastikan URL memiliki protokol
                let fullUrl = url;
                if (!url.startsWith('http://') && !url.startsWith('https://')) {
                    fullUrl = 'https://' + url;
                    urlInput.value = fullUrl;
                }
                
                // Tampilkan loading
                loading.classList.add('active');
                resultSection.classList.remove('active');
                
                try {
                    const html = await fetchHTML(fullUrl);
                    
                    // Tampilkan hasil
                    codeContent.textContent = html;
                    resultSection.classList.add('active');
                    
                    // Scroll ke hasil
                    resultSection.scrollIntoView({ behavior: 'smooth' });
                    
                } catch (error) {
                    // Tampilkan pesan error yang lebih informatif
                    const errorHtml = `
Error: ${error.message}

Kemungkinan penyebab:
1. Website memiliki perlindungan CORS yang ketat
2. Website memblokir akses dari proxy
3. Website memerlukan autentikasi
4. Koneksi internet bermasalah

Solusi:
- Coba website lain yang mungkin lebih terbuka
- Gunakan browser extension khusus untuk mengambil kode HTML
- Atau gunakan tools online seperti "View Page Source" di browser
                    `;
                    
                    codeContent.textContent = errorHtml;
                    resultSection.classList.add('active');
                } finally {
                    // Sembunyikan loading
                    loading.classList.remove('active');
                }
            });
            
            // Event listener untuk tombol salin
            copyBtn.addEventListener('click', function() {
                const code = codeContent.textContent;
                copyToClipboard(code);
                
                // Ubah teks tombol sementara
                const originalText = copyBtn.textContent;
                copyBtn.textContent = 'Tersalin!';
                
                setTimeout(() => {
                    copyBtn.textContent = originalText;
                }, 2000);
            });
            
            // Coba langsung mengambil kode untuk URL yang sudah ada
            setTimeout(() => {
                if (document.getElementById('websiteUrl').value) {
                    form.dispatchEvent(new Event('submit'));
                }
            }, 500);
        });
    </script>