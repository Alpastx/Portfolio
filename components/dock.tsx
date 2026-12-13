"use client";

import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { site } from "@/content/site";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type Transition } from "motion/react";
import { Home, Mail, Notebook, Play, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const ISLAND_EASE = [0.22, 1, 0.36, 1] as const;
const REVEAL: Transition = { duration: 0.32, ease: [0.45, 0, 0.55, 1] };
const SWELL: Transition = { type: "spring", stiffness: 420, damping: 26, mass: 0.6 };

type DockItem = {
  id: string;
  label: string;
  icon: ReactNode;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
};

const hoverQuery = "(hover: hover) and (pointer: fine)";

function useCanHover() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(hoverQuery);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(hoverQuery).matches,
    () => false,
  );
}

function NowPlaying({ onToggle }: { onToggle: () => void }) {
  const track = site.nowPlaying;

  return (
    <button type="button" aria-label={`Pause ${track.title}`} onClick={onToggle} className="flex w-full flex-col text-left">
      <span className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px]">
        <Image src={track.art} alt="" fill sizes="280px" className="object-cover" />
        <span className="absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
          <Play className="size-3.5 translate-x-px fill-current" />
        </span>
      </span>
      <span className="px-2 pt-2.5 pb-1">
        <span className="block truncate text-[15px] font-medium leading-tight text-white">{track.title}</span>
        <span className="mt-0.5 block truncate text-[12px] text-white/45">{track.artist}</span>
      </span>
    </button>
  );
}

function DockButton({ item, reveal, reduce }: { item: DockItem; reveal: boolean; reduce: boolean }) {
  const [hovered, setHovered] = useState(false);
  const open = reveal && hovered;
  const href = item.disabled ? undefined : item.href;
  const external = Boolean(href && (item.external || href.startsWith("http")));

  const className =
    "relative isolate inline-flex h-9 min-w-9 items-center justify-center rounded-full px-[11px] text-white/60 outline-none transition-colors duration-200 hover:text-white focus-visible:text-white focus-visible:shadow-[inset_0_0_0_1.5px_var(--signal)] aria-[current=page]:text-white max-sm:h-8 max-sm:min-w-8 max-sm:px-[9px] [-webkit-tap-highlight-color:transparent]";

  const body = (
    <>
      {item.active ? (
        <motion.span
          layoutId="dock-active"
          transition={reduce ? { duration: 0 } : REVEAL}
          className="absolute inset-1 -z-10 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
        />
      ) : null}
      <span className="inline-flex size-4 shrink-0 items-center justify-center max-sm:size-3.5">{item.icon}</span>
      <motion.span
        aria-hidden
        initial={false}
        animate={{ width: open ? "auto" : 0, opacity: open ? 1 : 0, marginLeft: open ? 7 : 0 }}
        transition={reduce ? { duration: 0 } : REVEAL}
        className="inline-block overflow-hidden whitespace-nowrap text-[13px] font-medium"
      >
        {item.label}
      </motion.span>
    </>
  );

  const shared = {
    "aria-label": item.label,
    title: item.label,
    className,
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
  };

  if (href && !external && !href.startsWith("mailto:")) {
    return (
      <Link href={href} aria-current={item.active ? "page" : undefined} {...shared}>
        {body}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} {...shared}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" disabled={item.disabled} onClick={item.onClick} {...shared}>
      {body}
    </button>
  );
}

function GlassGroup({ items, reveal, reduce }: { items: DockItem[]; reveal: boolean; reduce: boolean }) {
  return (
    <motion.div
      role="group"
      whileHover={reveal && !reduce ? { scale: 1.06 } : undefined}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={SWELL}
      className="glass flex items-center rounded-full p-0.5"
    >
      {items.map((item) => (
        <DockButton key={item.id} item={item} reveal={reveal} reduce={reduce} />
      ))}
    </motion.div>
  );
}

export function Dock() {
  const pathname = usePathname();
  const reduce = useReducedMotion() === true;
  const canHover = useCanHover();
  const [soundOn, setSoundOn] = useState(false);
  const [islandOpen, setIslandOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  const revealIsland = useCallback(() => {
    setIslandOpen(true);
    clearHideTimer();
    hideTimer.current = setTimeout(() => setIslandOpen(false), 3000);
  }, [clearHideTimer]);

  const ensureAudio = useCallback(() => {
    const existing = audioRef.current;
    if (existing) return existing;
    const audio = new Audio();
    audio.preload = "none";
    audio.src = site.soundSrc;
    const restart = () => {
      audio.currentTime = site.soundStart;
      void audio.play();
    };
    audio.addEventListener("ended", restart);
    audioRef.current = audio;
    return audio;
  }, []);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
      clearHideTimer();
    };
  }, [clearHideTimer]);

  const toggleSound = useCallback(() => {
    if (soundOn) {
      audioRef.current?.pause();
      setSoundOn(false);
      setIslandOpen(false);
      clearHideTimer();
      return;
    }
    const audio = ensureAudio();
    const cue = () => {
      audio.currentTime = site.soundStart;
    };
    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) cue();
    else audio.addEventListener("loadedmetadata", cue, { once: true });
    void audio
      .play()
      .then(() => {
        setSoundOn(true);
        revealIsland();
      })
      .catch(() => {
        setSoundOn(false);
      });
  }, [clearHideTimer, ensureAudio, revealIsland, soundOn]);

  const pages: DockItem[] = [
    { id: "home", label: "Home", icon: <Home className="size-full" />, href: "/", active: pathname === "/" },
    {
      id: "notes",
      label: "Notes",
      icon: <Notebook className="size-full" />,
      href: "/blog",
      active: pathname.startsWith("/blog"),
    },
  ];

  const links: DockItem[] = [
    {
      id: "github",
      label: "GitHub",
      icon: <GithubIcon className="size-full" />,
      href: site.profile.github,
      external: true,
      disabled: !site.profile.github,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      icon: <LinkedinIcon className="size-full" />,
      href: site.profile.linkedin,
      external: true,
      disabled: !site.profile.linkedin,
    },
    { id: "email", label: "Email", icon: <Mail className="size-full" />, href: `mailto:${site.profile.email}` },
  ];

  const sound: DockItem[] = [
    {
      id: "sound",
      label: soundOn ? "Sound on" : "Sound off",
      icon: soundOn ? <Volume2 className="size-full" /> : <VolumeX className="size-full text-critical" />,
      onClick: toggleSound,
    },
  ];

  return (
    <div className="fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-3 bottom-[max(1rem,env(safe-area-inset-bottom))]">
      <AnimatePresence initial={false}>
        {islandOpen ? (
          <motion.div
            key="now-playing"
            initial={reduce ? false : { opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={reduce ? { duration: 0.01 } : { duration: 0.45, ease: ISLAND_EASE }}
            className="glass w-64 rounded-[22px] p-1"
          >
            <NowPlaying onToggle={toggleSound} />
          </motion.div>
        ) : null}
      </AnimatePresence>
      <LayoutGroup>
        <nav aria-label="Site" className="flex items-center gap-2 max-sm:gap-1.5">
          <GlassGroup items={pages} reveal={canHover} reduce={reduce} />
          <GlassGroup items={links} reveal={canHover} reduce={reduce} />
          <GlassGroup items={sound} reveal={canHover} reduce={reduce} />
        </nav>
      </LayoutGroup>
    </div>
  );
}
