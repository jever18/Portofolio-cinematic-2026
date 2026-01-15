
class CinematicPortfolio {
    constructor() {
        this.audioCtx = null;
        this.analyser = null;
        this.source = null;
        this.dataArray = null;
        this.isAudioPlaying = false;
        this.pulseMultiplier = 1;

        this.init();
    }

    /* ================= 0. INITIALIZATION ================= */
    init() {
        gsap.registerPlugin(ScrollTrigger);

        document.body.style.overflow = "hidden";

        gsap.set("#main-content", { autoAlpha: 0, display: "none" });
        gsap.set(".logo-text-mini", { autoAlpha: 0, scale: 0.8 });
        
        this.introAnimation();
        this.bindEvents();
    }

    /* ================= 1. SCENE 1: INTRO & LOGO ================= */
    introAnimation() {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

        gsap.set(".cinematic-title, .sub-lead, .enter-btn", {
            autoAlpha: 0,
            y: 60,
            filter: "blur(20px)"
        });

        tl.to(".logo-text-mini", {
            autoAlpha: 1,
            scale: 1,
            duration: 1.2
        })
        .to(".cinematic-title", {
            autoAlpha: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 1.6,
            stagger: 0.2
        }, "-=0.8")
        .to(".sub-lead", {
            autoAlpha: 0.6,
            y: 0,
            filter: "blur(0px)",
            duration: 1
        }, "-=1")
        .to(".enter-btn", {
            autoAlpha: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 1
        }, "-=0.8");
    }

    /* ================= 2. GLOBAL EVENTS ================= */
    bindEvents() {
        document.querySelector(".enter-btn")
            ?.addEventListener("click", () => this.enterExperience());

        document.querySelector("#audio-toggle")
            ?.addEventListener("click", () => this.toggleAudio());

        document.querySelectorAll('.project-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-project');
                this.openProject(id);
            });
        });

        document.querySelector('.close-modal')?.addEventListener('click', () => this.closeProject());
        document.getElementById('project-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'project-modal') this.closeProject();
        });

        document.querySelectorAll(".skill-card, .project-card, .btn-outline-neon, .logo-text-mini, .profile-frame").forEach(el => {
            el.addEventListener("mouseenter", () => this.pulseMultiplier = 2.5);
            el.addEventListener("mouseleave", () => this.pulseMultiplier = 1);
        });
    }

    /* ================= 3. TRANSITION ENGINE ================= */
    async enterExperience() {
        const intro = document.getElementById("intro-overlay");
        const main = document.getElementById("main-content");
        const audio = document.getElementById("ambient-sound");

        if (!this.audioCtx) this.setupAudio(audio);
        audio.play().catch(() => console.log("Autoplay blocked by browser"));
        this.isAudioPlaying = true;
        document.getElementById("audio-status").innerText = "AUDIO ON";

        gsap.timeline({
            onStart: () => {
                main.style.display = "block";
            },
            onComplete: () => {
                intro.style.visibility = "hidden";
                document.body.style.overflow = "auto";
                this.initScrollScenes();
                this.initVisualizer();
            }
        })
        .to(intro, {
            yPercent: -100,
            duration: 1.2,
            ease: "expo.inOut"
        })
        .to(main, {
            autoAlpha: 1,
            duration: 0.8
        }, "-=0.6");
    }

    /* ================= 4. SCROLL REVEAL (ALL CHAPTERS) ================= */
    initScrollScenes() {
        ScrollTrigger.refresh();

        gsap.utils.toArray(".chapter").forEach(chapter => {
            const reveals = chapter.querySelectorAll(".reveal-text");

            gsap.from(reveals, {
                scrollTrigger: {
                    trigger: chapter,
                    start: "top 75%",
                    toggleActions: "play none none reverse"
                },
                y: 60,
                autoAlpha: 0,
                filter: "blur(16px)",
                stagger: 0.15,
                duration: 1.4,
                ease: "power4.out"
            });
        });

        gsap.from("footer", {
            scrollTrigger: {
                trigger: "footer",
                start: "top bottom",
            },
            opacity: 0,
            y: 40,
            duration: 1.2,
            ease: "power2.out"
        });
    }

    /* ================= 5. AUDIO & VISUALIZER ENGINE ================= */
    setupAudio(audioEl) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.analyser = this.audioCtx.createAnalyser();
        this.source = this.audioCtx.createMediaElementSource(audioEl);
        this.source.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
        this.analyser.fftSize = 256;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    }

    initVisualizer() {
        const canvas = document.getElementById("visualizer-canvas");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");

        const render = () => {
            requestAnimationFrame(render);
            if (!this.analyser) return;

            this.analyser.getByteFrequencyData(this.dataArray);
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const radius = 140;
            const len = this.dataArray.length;

            for (let i = 0; i < len; i++) {
                const value = this.dataArray[i];
                const angle = (i / len) * Math.PI * 2;
                const bar = (value * 0.8) * this.pulseMultiplier;

                const x1 = cx + Math.cos(angle) * radius;
                const y1 = cy + Math.sin(angle) * radius;
                const x2 = cx + Math.cos(angle) * (radius + bar);
                const y2 = cy + Math.sin(angle) * (radius + bar);

                ctx.strokeStyle = `rgba(0, 242, 255, ${value / 255 + 0.2})`;
                ctx.lineWidth = 3;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }

            // --- REACTIVE UI SYNC (Bass Frequency) ---
            const bass = this.dataArray[4] / 255;
            
            const profileImg = document.querySelector(".profile-img");
            if(profileImg) {
                profileImg.style.transform = `scale(${1 + bass * 0.08})`;
            }

            const logo = document.querySelector(".logo-text-mini");
            if(logo) {
                logo.style.textShadow = `0 0 ${bass * 25}px rgba(0, 242, 255, 0.8)`;
            }

            document.querySelectorAll(".icon-box i").forEach(icon => {
                icon.style.transform = `scale(${1 + bass * 0.3})`;
            });
            document.querySelectorAll(".pulse-ring").forEach(ring => {
                ring.style.transform = `translate(-50%, -50%) scale(${1 + bass * 1.5})`;
                ring.style.opacity = 0.1 + bass * 0.5;
            });
        };
        render();
    }

    /* ================= 6. PORTFOLIO MODAL LOGIC ================= */
    openProject(id) {
        const data = {
            "01": {
                title: "CHRISTMAS CARD",
                problem: "Kebanyakan orang kalau mau memngirim pesan hari besar merekaxmenggunakan foto atau cartu yang sudah ada di webnya langsung.",
                solution: "web card ini dibangun untuk mengirim pesan jari penting seperti hari Natal sesuai kartu yang dibuat.",
                tech: ["HTML", "CSS", "JS", "GSAP"],
                img: "img/IMG_20260106_090133.jpg"
            },
            "02": {
                title: "RUNNING WEB",
                problem: "Masalah hidup orang adalah malas beraktifitas seperti lari",
                solution: "Untuk menunjang hidup sehat seseorang maka web ini dibuat.",
                tech: ["REACT", "VITE", "FIREBASE"],
                img: "img/IMG_20260106_140600.jpg"
            }
        };

        const p = data[id];
        if (!p) return;

        document.getElementById('modal-img').src = p.img;
        document.getElementById('modal-title').innerText = p.title;
        document.getElementById('modal-problem').innerText = p.problem;
        document.getElementById('modal-solution').innerText = p.solution;
        
        const techEl = document.getElementById('modal-tech');
        techEl.innerHTML = p.tech.map(t => `<span class="badge border border-info text-info p-2 m-1">${t}</span>`).join('');

        const modal = document.getElementById('project-modal');
        modal.style.display = 'flex';
        
        gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.4 });
        gsap.fromTo(".modal-content", 
            { y: 80, scale: 0.95, opacity: 0 }, 
            { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.2)" }
        );
        
        document.body.style.overflow = "hidden";
    }

    closeProject() {
        const modal = document.getElementById('project-modal');
        gsap.to(modal, { 
            opacity: 0, 
            duration: 0.3, 
            onComplete: () => {
                modal.style.display = 'none';
                document.body.style.overflow = "auto";
            }
        });
    }

    /* ================= UTILS ================= */
    toggleAudio() {
        const audio = document.getElementById('ambient-sound');
        if (this.isAudioPlaying) {
            audio.pause();
            document.getElementById("audio-status").innerText = "AUDIO OFF";
        } else {
            audio.play();
            document.getElementById("audio-status").innerText = "AUDIO ON";
        }
        this.isAudioPlaying = !this.isAudioPlaying;
    }
}

// Global Start on Window Load
window.addEventListener("load", () => {
    new CinematicPortfolio();
});
