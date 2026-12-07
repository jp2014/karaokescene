import { inArray } from 'drizzle-orm';
import { db, schema } from '../../db/client.ts';
import { cardsById } from '../../lib/cards.ts';
import { clock, localParts } from '../../lib/clock.ts';
import type { User } from '../../lib/context.ts';
import { DEFAULT_CENTER, DISCOVERY_RADIUS_MI, distanceMi, type LatLng } from '../../lib/geo.ts';
import { notFound } from '../../lib/http.ts';
import { busyLevel, presence, REGULAR_AFTER } from '../presence/service.ts';
import { reputation } from '../reputation/service.ts';
import { social } from '../social/service.ts';
import { liveNight, nextNight, tonight } from '../venues/schedule.ts';
import { venues } from '../venues/service.ts';

export type DiscoverFilters = {
  center?: LatLng;
  radiusMi?: number;
  /** Only venues whose karaoke night overlaps this local-time window (minutes from midnight). */
  fromMin?: number;
  toMin?: number;
  liveOnly?: boolean;
  kjNowOnly?: boolean;
  tonightOnly?: boolean;
};

/** Discovery composes venues + schedule + live presence into what the map and lists show. */
export const discovery = {
  async nearby(viewer: User | null, f: DiscoverFilters = {}) {
    const center = f.center ?? DEFAULT_CENTER;
    const radius = f.radiusMi ?? DISCOVERY_RADIUS_MI;
    const now = clock.now();
    const today = localParts(now);
    const [all, nights, kjNow, counts, favVenues, specials] = await Promise.all([
      venues.all(),
      venues.nights(),
      presence.kjNowByVenue(),
      presence.liveCounts(viewer?.id),
      viewer ? social.favoriteVenueIds(viewer.id) : Promise.resolve([] as string[]),
      db.select().from(schema.specials),
    ]);
    const kjCards = await cardsById(nights.map((n) => n.kjId).filter((x): x is string => !!x));
    const friendCards = await cardsById([...counts.values()].flatMap((c) => c.friendIds));

    const items = all.map((v) => {
      const vNights = nights.filter((n) => n.venueId === v.id);
      const liveN = liveNight(vNights, now);
      const tonightN = liveN ?? tonight(vNights, now);
      const next = nextNight(vNights, now);
      const live = counts.get(v.id);
      const count = live?.count ?? 0;
      const kjOnSite = kjNow.get(v.id);
      return {
        id: v.id,
        slug: v.slug,
        name: v.name,
        tagline: v.tagline,
        neighborhood: v.neighborhood,
        city: v.city,
        lat: v.lat,
        lng: v.lng,
        hue: v.hue,
        vibes: v.vibes,
        photoUrl: v.photoUrl,
        venueTypes: v.venueTypes,
        claimed: v.claimed,
        isPremiere: v.isPremiere,
        distanceMi: Math.round(distanceMi(center, v) * 10) / 10,
        isLive: !!liveN,
        tonight: tonightN ? { startMin: tonightN.startMin, endMin: tonightN.endMin, kj: tonightN.kjId ? (kjCards.get(tonightN.kjId) ?? null) : null } : null,
        nextNight: next ? { startsAt: next.startsAt, dayOfWeek: next.night.dayOfWeek, kj: next.night.kjId ? (kjCards.get(next.night.kjId) ?? null) : null } : null,
        kjNow: kjOnSite ? { kj: kjOnSite.kj, since: kjOnSite.session.startedAt } : null,
        crowd: { count, level: busyLevel(count, v.capacity) },
        friendsHere: (live?.friendIds ?? []).map((id) => friendCards.get(id)!).filter(Boolean),
        isFavorite: favVenues.includes(v.id),
        specialsToday: specials.filter((s) => s.venueId === v.id && s.days.includes(today.dayOfWeek)).map((s) => ({ title: s.title, price: s.price })),
        nightsPerWeek: vNights.length,
      };
    });

    const filtered = items.filter((v) => {
      if (v.distanceMi > radius) return false;
      if (f.liveOnly && !v.isLive) return false;
      if (f.kjNowOnly && !v.kjNow) return false;
      if (f.tonightOnly && !v.tonight) return false;
      if (f.fromMin != null && f.toMin != null) {
        if (!v.tonight) return false;
        if (v.tonight.endMin <= f.fromMin || v.tonight.startMin >= f.toMin) return false;
      }
      return true;
    });
    // Priority listing: within the same live status, Premiere Partners float up.
    const score = (v: (typeof items)[number]) => (v.kjNow ? 4 : 0) + (v.isLive ? 2 : 0) + (v.isPremiere ? 1.5 : 0) + (v.tonight ? 1 : 0) - v.distanceMi / 25;
    filtered.sort((a, b) => score(b) - score(a));
    return {
      now,
      center,
      radiusMi: radius,
      venues: filtered,
      outsideRadius: items.filter((v) => v.distanceMi > radius).length,
    };
  },

  /** Public, anonymized live pulse for the Welcome marquee board. */
  async pulse() {
    const res = await this.nearby(null, { radiusMi: 50 });
    const liveRooms = res.venues.filter((v) => v.isLive || v.kjNow);
    const kjCount = res.venues.filter((v) => v.kjNow).length;
    const singersOut = res.venues.reduce((n, v) => n + v.crowd.count, 0);
    return {
      now: res.now,
      liveCount: liveRooms.length,
      kjCount,
      singersOut,
      totalVenues: res.venues.length,
      marquee: res.venues.slice(0, 10).map((v) => ({
        slug: v.slug,
        name: v.name,
        neighborhood: v.neighborhood,
        kjName: v.kjNow?.kj.displayName ?? v.tonight?.kj?.displayName ?? null,
        kjNow: !!v.kjNow,
        isLive: v.isLive,
        crowdCount: v.crowd.count,
        crowdLevel: v.crowd.level,
        special: v.specialsToday[0] ?? null,
      })),
    };
  },

  async venueDetail(viewer: User | null, slug: string) {
    const v = (await venues.bySlug(slug)) ?? notFound('Venue');
    const venue = v!;
    const now = clock.now();
    // Independent reads start together; each round trip to the database adds latency in production.
    const premierOnly = <T,>(p: () => Promise<T>) => (venue.isPremiere ? p() : Promise.resolve(null));
    const [nights, kjSession, here, counts, events, specials, gallery, whosGoing, peak, kjs, favIds, owner, myCheckin, friendList, myVisits] = await Promise.all([
      venues.nightsFor(venue.id),
      presence.activeKjSession(venue.id),
      presence.here(venue.id, viewer),
      presence.liveCounts(viewer?.id),
      venues.upcomingEvents(venue.id, 6),
      venues.specialsFor(venue.id),
      venues.gallery(venue.id),
      premierOnly(async () => venues.whosGoing(venue.id, viewer?.id, await social.hiddenIds(viewer?.id))),
      premierOnly(() => presence.peakHours(venue.id)),
      venues.kjsFor(venue.id),
      viewer ? social.favoriteVenueIds(viewer.id) : Promise.resolve([] as string[]),
      db.select().from(schema.users).where(inArray(schema.users.id, [venue.ownerId])),
      viewer ? presence.currentCheckin(viewer.id) : Promise.resolve(null),
      viewer ? social.friendIds(viewer.id) : Promise.resolve([] as string[]),
      viewer?.role === 'singer' ? presence.visitCount(viewer.id, venue.id) : Promise.resolve(0),
    ]);
    const kjIds = [...nights.map((n) => n.kjId).filter((x): x is string => !!x), ...(kjSession ? [kjSession.kjId] : [])];
    const [kjCards, badges] = await Promise.all([
      cardsById([...kjIds, ...(venue.createdById ? [venue.createdById] : [])]),
      reputation.summaries([venue.ownerId, ...kjs.map((k) => k.id)]),
    ]);
    const liveN = liveNight(nights, now);
    const friendIds = new Set(friendList);
    const kjBadges = kjs.map((k) => ({ ...k, badges: badges.get(k.id)!.slice(0, 4) }));
    const ratings = badges.get(venue.ownerId)!;
    const createdBy = venue.createdById ? (kjCards.get(venue.createdById) ?? null) : null;
    return {
      now,
      venue: { ...venue, ownerHandle: owner[0]?.handle ?? null, createdBy },
      ratings,
      myVisits,
      regularAfter: REGULAR_AFTER,
      isLive: !!liveN,
      schedule: nights.map((n) => ({ ...n, kj: n.kjId ? (kjCards.get(n.kjId) ?? null) : null, isLive: n.id === liveN?.id })),
      kjNow: kjSession ? { kj: kjCards.get(kjSession.kjId)!, since: kjSession.startedAt } : null,
      crowd: (() => {
        const total = Math.max(here.length, counts.get(venue.id)?.count ?? 0);
        return { count: total, level: busyLevel(total, venue.capacity), friends: here.filter((h) => friendIds.has(h.id)) };
      })(),
      here,
      events,
      specials,
      gallery,
      // Who's Going and Peak Hours are Venue Premier features: only shown for Premier venues.
      whosGoing,
      peakHours: peak,
      kjs: kjBadges,
      isFavorite: favIds.includes(venue.id),
      myCheckin: myCheckin?.venueId === venue.id ? myCheckin : null,
      canManage: viewer?.id === venue.ownerId,
      canHost: viewer?.role === 'kj' && kjs.some((k) => k.id === viewer.id),
    };
  },
};
