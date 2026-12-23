/**
 * Runs a pixel scene: rebuilds it when its canvas changes size, draws at a low
 * frame rate while it can be seen, and fades between day and night. People who
 * ask for less motion get a single still picture.
 */
export function usePixelLoop(
  canvas: Ref<HTMLCanvasElement | undefined>,
  scene: {
    build(width: number, height: number, still: boolean): void;
    frame(time: number, night: number, still: boolean): void;
  },
  interval = 50
) {
  const colorMode = useColorMode();
  const target = () => (colorMode.value === "dark" ? 1 : 0);
  let night = 1;
  let raf = 0;
  let last = 0;
  let size = "";
  let visible = true;
  let still = false;
  let stop = () => {};

  const picture = () => {
    if (size) scene.frame(3, (night = target()), true);
  };
  function build() {
    const { clientWidth: w, clientHeight: h } = canvas.value!;
    if (!w || !h || size === `${w}x${h}`) return;
    size = `${w}x${h}`;
    scene.build(w, h, still);
    scene.frame(still ? 3 : performance.now() / 1000, night, still);
  }
  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    if (t - last < interval) return;
    const step = Math.min(100, t - last) / 900;
    last = t;
    const goal = target();
    night += Math.sign(goal - night) * Math.min(step, Math.abs(goal - night));
    if (size) scene.frame(t / 1000, night, false);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (still) picture();
    else if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  }

  onMounted(() => {
    night = target();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      still = motion.matches;
      run();
    };
    still = motion.matches;
    build();
    const resize = new ResizeObserver(build);
    resize.observe(canvas.value!);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    seen.observe(canvas.value!);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", run);
    stop = () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", run);
    };
  });
  watch(
    () => colorMode.value,
    () => still && picture()
  );
  onBeforeUnmount(() => stop());

  return { redraw: () => still && picture() };
}
