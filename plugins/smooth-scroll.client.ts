import type { ScrollSmoother as Smoother } from "gsap/ScrollSmoother";

/**
 * Smooth scrolling with GSAP ScrollSmoother, for mouse and trackpad only.
 * Phones already scroll smoothly, and people who ask for less motion get the
 * browser's own scrolling, so neither downloads GSAP.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const wanted = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
  );
  let smoother: Smoother | undefined;
  let refresh = () => {};

  async function start() {
    if (smoother || !wanted.matches) return;
    const { ScrollSmoother, ScrollTrigger } = await import("~/lib/smoother");
    if (smoother || !wanted.matches) return;
    document.documentElement.classList.add("smoothed");
    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      // Long enough to feel smooth, short enough to stay under the hand.
      smooth: 0.6,
    });
    refresh = () => ScrollTrigger.refresh();
  }
  function stop() {
    const y = window.scrollY;
    smoother?.kill();
    smoother = undefined;
    document.documentElement.classList.remove("smoothed");
    window.scrollTo(0, y);
  }

  nuxtApp.hook("app:mounted", () => {
    start();
    wanted.addEventListener("change", () =>
      wanted.matches ? start() : stop()
    );
  });

  // A new page starts where the router put it, without gliding there.
  let path = useRoute().path;
  nuxtApp.hook("page:finish", () => {
    const now = useRouter().currentRoute.value.path;
    if (now === path) return;
    path = now;
    setTimeout(() => {
      if (!smoother) return;
      refresh();
      // Going back restores the saved place; a new page starts at the top.
      smoother.scrollTop(window.history.state?.scroll?.top ?? 0);
    }, 60);
  });

  // The content is moved by a transform, so the browser can't find #targets.
  document.addEventListener("click", (e) => {
    if (!smoother || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const link = (e.target as Element).closest?.('a[href^="#"]');
    const target =
      link && document.getElementById(link.getAttribute("href")!.slice(1));
    if (!target) return;
    e.preventDefault();
    smoother.scrollTo(target, true, "top top");
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });
});
