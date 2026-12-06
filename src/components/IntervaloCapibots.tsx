import { useState } from "react";
import { Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import intervalo from "@/data/intervalo.json";
import { trackEvent } from "@/lib/analytics";

type Video = {
  id: string;
  episode: number;
  title: string;
  date: string;
  participant?: string;
  description?: string;
};

const videos = ([...intervalo.videos] as Video[]).sort((a, b) =>
  a.date.localeCompare(b.date),
);

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });

// Mostra só a miniatura; o iframe (youtube-nocookie) só é carregado quando a pessoa clica
const IntervaloCapibots = () => {
  const [current, setCurrent] = useState(videos[0]);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    setPlaying(true);
    trackEvent("video_play", {
      video_id: current.id,
      page_path: window.location.pathname,
    });
  };

  const select = (video: Video) => {
    setCurrent(video);
    setPlaying(true);
    trackEvent("video_play", {
      video_id: video.id,
      page_path: window.location.pathname,
    });
  };

  const title = `Ep. ${current.episode}: ${current.title}`;

  return (
    <div className="container mx-auto px-4">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold mb-2">
          Intervalo Capibots
        </h2>
        <p className="text-sm md:text-base opacity-80">
          A equipe conta o próprio trabalho em vídeo. Novos episódios ainda vão
          sair.
        </p>
      </div>

      <div className="max-w-5xl mx-auto grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div>
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
            {playing ? (
              <iframe
                key={current.id}
                src={`https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&rel=0`}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 w-full h-full"
              />
            ) : (
              <button
                type="button"
                onClick={play}
                aria-label={`Assistir: ${title}`}
                className="group absolute inset-0 w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <img
                  src={`https://i.ytimg.com/vi/${current.id}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                    <Play className="h-7 w-7 ml-1" fill="currentColor" />
                  </span>
                </span>
              </button>
            )}
          </div>
          <p className="mt-3 font-semibold">{title}</p>
          {current.description && (
            <p className="mt-1 text-sm opacity-90">{current.description}</p>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">
            {videos.length} episódios
          </p>
          <div className="relative">
            <ul
              className="flex flex-col gap-2 lg:max-h-[24.25rem] lg:overflow-y-scroll lg:pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/40 hover:[&::-webkit-scrollbar-thumb]:bg-white/60"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(255,255,255,0.4) transparent",
              }}
            >
              {videos.map((video) => {
                const active = video.id === current.id;
                return (
                  <li key={video.id}>
                    <button
                      type="button"
                      onClick={() => select(video)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        active ? "bg-white/25" : "hover:bg-white/15"
                      }`}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        className="w-28 shrink-0 aspect-video rounded object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs opacity-70">
                          Ep. {video.episode} · {formatDate(video.date)}
                        </span>
                        <span className="block text-sm font-medium leading-snug">
                          {video.title}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:block h-10 rounded-b-lg bg-gradient-to-t from-secondary/90 to-transparent"
            />
          </div>
        </div>
      </div>

      <div className="text-center mt-8">
        <Button
          asChild
          variant="outline"
          className="bg-transparent text-white border-white/60 hover:bg-white/15 hover:text-white"
        >
          <a
            href={intervalo.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver a playlist no YouTube <ExternalLink className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );
};

export default IntervaloCapibots;
