import { ArrowRight, Blocks, Box, Cpu, ImagePlus, Layers } from 'lucide-react';
import type { ManagedKitItem } from '../types';

interface RoboticsKitsSectionProps {
  kits: ManagedKitItem[];
  loading: boolean;
  error?: string | null;
  onEnquireKit: (kitName: string) => void;
}

const DEFAULT_CATEGORY_TILES = [
  { key: 'default-modules', title: 'Modules', icon: Cpu },
  { key: 'default-components', title: 'Components', icon: Layers },
  { key: 'default-kits', title: 'Kits', icon: Box },
  { key: 'default-building-blocks', title: 'Building Blocks', icon: Blocks },
] as const;

function KitPhotoPlaceholder({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center text-center bg-tint border border-dashed border-rule text-ink-muted ${
        compact ? 'p-3' : 'p-6'
      }`}
    >
      <ImagePlus
        className={`${compact ? 'h-6 w-6 mb-1.5' : 'h-9 w-9 mb-2.5'} text-accent-text/80`}
        aria-hidden="true"
      />
      <p className={`${compact ? 'text-xs' : 'text-sm'} font-semibold leading-snug max-w-[20ch]`}>
        {label}
      </p>
    </div>
  );
}

export function RoboticsKitsSection({ kits, loading, error, onEnquireKit }: RoboticsKitsSectionProps) {
  const kitCards = kits.filter((item) => item.kind === 'kit');
  const categoryTiles = kits.filter((item) => item.kind === 'category');

  const featuredKit =
    kitCards.find((item) => item.featured === true) ||
    kitCards.find((item) => /witblox/i.test(item.title)) ||
    kitCards.find((item) => /101/i.test(item.badge)) ||
    kitCards.find((item) => /witblox/i.test(item.description)) ||
    kitCards.find((item) => Boolean(item.image)) ||
    kitCards[0] ||
    null;
  const otherKitCards = featuredKit
    ? kitCards.filter((item) => item.id !== featuredKit.id)
    : kitCards;

  return (
    <section id="kits" className="py-16 lg:py-24 bg-tint text-ink scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-bold text-accent-text uppercase tracking-wide">
            Robotics Kits
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-primary leading-tight">
            Get started with our kits
          </h2>
          <p className="mt-2 text-base text-ink-muted leading-relaxed">
            Hands-on hardware kits and building parts for young makers.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-surface border border-rule overflow-hidden animate-pulse grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 aspect-[4/3] bg-tint" />
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 space-y-4">
              <div className="h-6 w-36 rounded-lg bg-tint" />
              <div className="h-8 w-3/4 rounded bg-tint" />
              <div className="h-16 w-full rounded bg-tint" />
              <div className="h-12 w-40 rounded-full bg-tint" />
            </div>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl bg-surface border border-error/40 p-8 text-center text-error font-semibold"
          >
            {error}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Featured WitBlox DIY Robotics Kit: image LEFT, intro RIGHT vertically centred (stacked on mobile) */}
            <article className="group rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft grid grid-cols-1 lg:grid-cols-12 items-center transition-all duration-300 hover:border-primary/50 hover:shadow-soft-hover">
              <div className="lg:col-span-6 p-4 sm:p-5 lg:p-6">
                <div
                  className={`aspect-[4/3] rounded-xl overflow-hidden bg-tint border border-rule flex items-center justify-center ${
                    featuredKit?.image ? 'p-2 sm:p-3' : ''
                  }`}
                >
                  {featuredKit?.image ? (
                    <img
                      src={featuredKit.image}
                      alt={featuredKit.imageAlt || featuredKit.title || 'WitBlox DIY Robotics Kit'}
                      loading="lazy"
                      className="max-w-full max-h-full w-auto h-auto object-contain"
                    />
                  ) : (
                    <KitPhotoPlaceholder label="Upload WitBlox kit photo in Admin → Kits" />
                  )}
                </div>

                {featuredKit && featuredKit.sampleImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {featuredKit.sampleImages.slice(0, 3).map((sampleUrl, idx) => (
                      <div
                        key={`${featuredKit.id}-sample-${idx}`}
                        className="aspect-[4/3] rounded-lg overflow-hidden bg-tint border border-rule"
                      >
                        <img
                          src={sampleUrl}
                          alt={`${featuredKit.title || 'WitBlox DIY Robotics Kit'} sample project ${idx + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 p-6 pt-2 sm:p-8 sm:pt-2 lg:p-10 lg:pl-4 flex flex-col justify-center items-start lg:self-center">
                <span className="inline-flex items-center px-3 py-1 rounded-lg bg-highlight text-ink text-xs font-bold shadow-soft">
                  For 101+ Projects
                </span>

                <h3 className="mt-4 text-2xl sm:text-3xl font-bold text-primary leading-tight">
                  WitBlox DIY Robotics Kit
                </h3>

                <p className="mt-3 text-base text-ink-muted leading-relaxed max-w-[50ch]">
                  WitBlox DIY Robotics Kit helps children build, play and learn with 101+ projects. Its modular plug-and-play circuits make it easy to plug, snap and build robots.
                </p>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onEnquireKit('WitBlox DIY Robotics Kit')}
                    className="btn-primary min-h-[48px] px-7"
                  >
                    <span>Enquire Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            {/* Keep any other kits added from the admin dashboard */}
            {otherKitCards.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
                {otherKitCards.map((kit) => (
                  <article
                    key={kit.id}
                    className="group h-full flex flex-col rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-soft-hover motion-reduce:hover:translate-y-0"
                  >
                    <div className="relative p-3 pb-0">
                      {kit.badge && (
                        <span className="absolute top-6 left-6 z-10 inline-flex items-center px-2.5 py-1 rounded-lg bg-highlight text-ink text-xs font-bold shadow-soft">
                          {kit.badge}
                        </span>
                      )}

                      {/* Main kit box photo */}
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-tint border border-rule">
                        {kit.image ? (
                          <img
                            src={kit.image}
                            alt={kit.imageAlt || kit.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                          />
                        ) : (
                          <KitPhotoPlaceholder label="Kit box photo placeholder" />
                        )}
                      </div>

                      {/* Sample project photo strip */}
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((idx) => {
                          const sampleUrl = kit.sampleImages[idx];
                          return (
                            <div
                              key={`${kit.id}-sample-${idx}`}
                              className="aspect-[4/3] rounded-lg overflow-hidden bg-tint border border-rule"
                            >
                              {sampleUrl ? (
                                <img
                                  src={sampleUrl}
                                  alt={`${kit.title} sample project ${idx + 1}`}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-tint border border-dashed border-rule text-ink-muted/70">
                                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                                  <span className="sr-only">Sample project photo placeholder</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-xl font-bold text-primary leading-snug">{kit.title}</h3>
                      {kit.description && (
                        <p className="mt-1.5 text-sm text-ink-muted leading-relaxed line-clamp-2">
                          {kit.description}
                        </p>
                      )}

                      <div className="mt-auto pt-5">
                        <button
                          type="button"
                          onClick={() => onEnquireKit(kit.title)}
                          className="w-full btn-primary min-h-[48px]"
                        >
                          <span>Enquire</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Row 2: 4 category tiles on desktop, 2 per row on mobile */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {categoryTiles.length > 0
            ? categoryTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => onEnquireKit(tile.title)}
                  className="group relative aspect-square rounded-2xl overflow-hidden bg-surface border border-rule text-left shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-soft-hover motion-reduce:hover:translate-y-0 cursor-pointer"
                  aria-label={`Enquire about ${tile.title}`}
                >
                  {tile.image ? (
                    <img
                      src={tile.image}
                      alt={tile.imageAlt || tile.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05] motion-reduce:group-hover:scale-100"
                    />
                  ) : (
                    <div className="w-full h-full pb-12">
                      <KitPhotoPlaceholder label="Placeholder — replace in Admin → Kits" compact />
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-white/95 backdrop-blur-sm border-t border-rule px-3.5 py-3 flex items-center justify-between gap-2">
                    <span className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink leading-tight truncate">
                      {tile.title}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-primary shrink-0">
                      <span>Enquire</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))
            : DEFAULT_CATEGORY_TILES.map(({ key, title, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onEnquireKit(title)}
                  className="group relative aspect-square rounded-2xl overflow-hidden bg-surface border border-dashed border-rule text-left transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 motion-reduce:hover:translate-y-0 cursor-pointer"
                  aria-label={`Enquire about ${title}`}
                >
                  <div className="w-full h-full pb-12 flex flex-col items-center justify-center bg-tint text-ink-muted p-4 text-center">
                    <Icon className="h-9 w-9 text-primary/80 mb-2" aria-hidden="true" />
                    <span className="text-xs font-semibold">Placeholder — replace in Admin → Kits</span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 bg-white/95 border-t border-rule px-3.5 py-3 flex items-center justify-between gap-2">
                    <span className="font-[var(--font-heading)] text-base sm:text-lg font-bold text-ink leading-tight truncate">
                      {title}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-primary shrink-0">
                      <span>Enquire</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))}
        </div>
      </div>
    </section>
  );
}
