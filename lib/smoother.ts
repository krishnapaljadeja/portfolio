// Kept in one module so GSAP becomes a single file that loads only on demand.
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
export { ScrollSmoother, ScrollTrigger };
