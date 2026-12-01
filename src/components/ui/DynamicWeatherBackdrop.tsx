import React, { useEffect, useRef } from 'react';
import { WeatherConditionType } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';

interface BackdropProps {
  condition: WeatherConditionType;
  isDay?: boolean;
}

export const DynamicWeatherBackdrop: React.FC<BackdropProps> = ({ condition, isDay = true }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Raindrop particles
    interface RainParticle {
      x: number;
      y: number;
      speed: number;
      length: number;
      opacity: number;
    }

    // Splash ripple particles
    interface SplashParticle {
      x: number;
      y: number;
      radius: number;
      maxRadius: number;
      opacity: number;
    }

    // Celestial Star particles
    interface StarParticle {
      x: number;
      y: number;
      radius: number;
      alpha: number;
      twinkleSpeed: number;
    }

    // Snowflake particles
    interface SnowParticle {
      x: number;
      y: number;
      radius: number;
      speed: number;
      swing: number;
      swingSpeed: number;
    }

    const rainParticles: RainParticle[] = [];
    const splashParticles: SplashParticle[] = [];
    const stars: StarParticle[] = [];
    const snowParticles: SnowParticle[] = [];

    // Initialize rain
    if (condition === 'rainy' || condition === 'stormy') {
      const count = condition === 'stormy' ? 140 : 90;
      for (let i = 0; i < count; i++) {
        rainParticles.push({
          x: Math.random() * (width + 200) - 100,
          y: Math.random() * height,
          speed: 15 + Math.random() * 12,
          length: 18 + Math.random() * 22,
          opacity: 0.15 + Math.random() * 0.35,
        });
      }
    }

    // Initialize stars for clear night
    if (!isDay && (condition === 'sunny' || condition === 'cloudy')) {
      for (let i = 0; i < 120; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * (height * 0.75),
          radius: 0.5 + Math.random() * 1.5,
          alpha: 0.2 + Math.random() * 0.8,
          twinkleSpeed: 0.01 + Math.random() * 0.03,
        });
      }
    }

    // Initialize snow
    if (condition === 'snowy') {
      for (let i = 0; i < 70; i++) {
        snowParticles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 1 + Math.random() * 2.5,
          speed: 0.8 + Math.random() * 1.5,
          swing: Math.random() * Math.PI * 2,
          swingSpeed: 0.02 + Math.random() * 0.03,
        });
      }
    }

    let lightningTimer = 0;
    let lightningFlash = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Render Night Stars
      if (!isDay && stars.length > 0) {
        ctx.fillStyle = '#FFFFFF';
        for (const star of stars) {
          star.alpha += Math.sin(Date.now() * star.twinkleSpeed) * 0.02;
          const clampedAlpha = Math.max(0.1, Math.min(1, star.alpha));
          ctx.globalAlpha = clampedAlpha;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 2. Render Rain
      if (condition === 'rainy' || condition === 'stormy') {
        ctx.strokeStyle = theme === 'dark' ? 'rgba(125, 211, 252, 0.45)' : 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1.2;

        for (const p of rainParticles) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + p.length);
          ctx.stroke();

          p.y += p.speed;
          p.x -= 2;

          // Splash trigger
          if (p.y > height - 40) {
            if (Math.random() > 0.85 && splashParticles.length < 30) {
              splashParticles.push({
                x: p.x,
                y: height - Math.random() * 30,
                radius: 1,
                maxRadius: 8 + Math.random() * 10,
                opacity: 0.4,
              });
            }
            p.y = -p.length;
            p.x = Math.random() * (width + 200) - 100;
          }
        }

        // Render water splashes at bottom
        for (let i = splashParticles.length - 1; i >= 0; i--) {
          const sp = splashParticles[i];
          ctx.strokeStyle = `rgba(186, 230, 253, ${sp.opacity})`;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, sp.radius * 1.8, sp.radius * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();

          sp.radius += 0.6;
          sp.opacity -= 0.025;

          if (sp.opacity <= 0 || sp.radius >= sp.maxRadius) {
            splashParticles.splice(i, 1);
          }
        }

        // 3. Render Thunderstorm Lightning Flash
        if (condition === 'stormy') {
          lightningTimer++;
          if (lightningTimer > 300 && Math.random() > 0.96) {
            lightningFlash = 0.28;
            lightningTimer = 0;
          }
          if (lightningFlash > 0) {
            ctx.fillStyle = `rgba(224, 231, 255, ${lightningFlash})`;
            ctx.fillRect(0, 0, width, height);
            lightningFlash -= 0.03;
          }
        }
      }

      // 4. Render Snow
      if (condition === 'snowy') {
        ctx.fillStyle = theme === 'dark' ? 'rgba(255, 255, 255, 0.75)' : 'rgba(203, 213, 225, 0.85)';
        for (const sp of snowParticles) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
          ctx.fill();

          sp.y += sp.speed;
          sp.swing += sp.swingSpeed;
          sp.x += Math.sin(sp.swing) * 0.8;

          if (sp.y > height) {
            sp.y = -5;
            sp.x = Math.random() * width;
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [condition, isDay, theme]);

  // Deep Navy Apple-style atmospheric gradients for Dark Mode; Soft Cool-Grey for Light Mode
  const getGradient = () => {
    if (theme === 'dark') {
      switch (condition) {
        case 'rainy':
          return 'bg-gradient-to-b from-[#060D1A] via-[#091529] to-[#040810]';
        case 'stormy':
          return 'bg-gradient-to-b from-[#0B0C1E] via-[#10142C] to-[#060712]';
        case 'cloudy':
          return 'bg-gradient-to-b from-[#070D18] via-[#0B1526] to-[#04070D]';
        case 'foggy':
          return 'bg-gradient-to-b from-[#0C121D] via-[#111927] to-[#080C13]';
        case 'snowy':
          return 'bg-gradient-to-b from-[#071120] via-[#0D1C34] to-[#050B14]';
        case 'sunny':
        default:
          return isDay
            ? 'bg-gradient-to-b from-[#081326] via-[#0A1B38] to-[#050C19]'
            : 'bg-gradient-to-b from-[#03060E] via-[#060E1F] to-[#020409]';
      }
    } else {
      // Light Mode: Premium Soft Cool-Grey (#EEF3FA) SaaS backdrop
      return 'bg-[#EEF3FA]';
    }
  };

  return (
    <div className={`fixed inset-0 pointer-events-none z-0 transition-colors duration-1000 ${getGradient()}`}>
      {/* Cinematic Ambient Glows */}
      {theme === 'dark' ? (
        <>
          {condition === 'sunny' && isDay && (
            <div className="absolute -top-32 right-12 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-amber-400/20 via-sky-400/10 to-transparent blur-[140px] pointer-events-none" />
          )}
          {condition === 'rainy' && (
            <div className="absolute top-0 inset-x-0 h-[400px] bg-gradient-to-b from-sky-500/15 via-blue-600/5 to-transparent blur-[120px] pointer-events-none" />
          )}
          {condition === 'stormy' && (
            <div className="absolute top-10 left-1/4 w-[700px] h-[350px] bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-transparent blur-[140px] pointer-events-none" />
          )}
          {!isDay && (
            <div className="absolute top-8 right-20 w-32 h-32 rounded-full bg-sky-200/10 blur-[80px] pointer-events-none" />
          )}
        </>
      ) : (
        <>
          {/* Subtle atmospheric tint in Light Mode */}
          <div className="absolute -top-24 right-0 w-[550px] h-[450px] rounded-full bg-gradient-to-bl from-blue-300/15 via-sky-200/10 to-transparent blur-[140px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[350px] rounded-full bg-gradient-to-tr from-sky-200/15 via-indigo-100/10 to-transparent blur-[140px] pointer-events-none" />
        </>
      )}

      {/* Particle Canvas */}
      <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${theme === 'dark' ? 'opacity-80' : 'opacity-35'}`} />
    </div>
  );
};
