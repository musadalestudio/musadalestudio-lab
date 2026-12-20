/**
 * The hero doodle: the studio's little office, where the team meets and talks.
 * Hand-drawn line art in one ink: a long table with papers, a laptop and
 * coffee, two chairs, a pendant lamp, a pinboard, a plant and a side table.
 * A light "wobble" filter makes the lines feel drawn rather than ruled.
 */
export function OfficeDoodle({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`office-doodle ${className}`}
      viewBox="0 0 820 430"
      role="img"
      aria-label="A doodle of the studio office: a long table with papers, a laptop and coffee cups, two chairs, a lamp, a pinboard and a plant">
      <defs>
        <filter id="wobble" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
      </defs>

      <g
        filter="url(#wobble)"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round">
        {/* floor */}
        <path d="M30 388 C180 385 320 391 470 387 S700 384 790 388" strokeWidth="2" />
        <path d="M70 398 L120 398 M600 397 L660 397 M300 399 L330 399" strokeWidth="1.6" />

        {/* pinboard on the wall */}
        <g transform="translate(30 -20)">
        <path d="M92 74 L262 68 L266 182 L96 188 Z" fill="var(--paper)" />
        <circle cx="120" cy="80" r="3" fill="currentColor" />
        <circle cx="238" cy="75" r="3" fill="currentColor" />
        {/* sticky notes */}
        <path d="M112 98 L150 96 L152 132 L114 134 Z" fill="var(--paper)" />
        <path d="M120 108 L142 107 M120 116 L138 115 M120 124 L134 124" strokeWidth="1.6" />
        <path d="M164 104 L200 100 L204 136 L168 140 Z" fill="var(--paper)" />
        <path d="M174 112 C182 106 190 120 196 112" strokeWidth="1.6" />
        <path d="M174 126 L194 124" strokeWidth="1.6" />
        <path d="M214 92 L248 94 L246 128 L212 126 Z" fill="var(--paper)" />
        <path d="M222 112 L230 120 L242 102" strokeWidth="1.8" />
        <path d="M118 150 C140 146 160 158 182 150 S220 146 240 154" strokeWidth="1.6" />
        <path d="M118 164 L178 162" strokeWidth="1.6" />
        </g>

        {/* pendant lamp */}
        <path d="M430 0 L430 72" strokeWidth="1.8" />
        <path d="M398 104 C402 84 416 74 430 74 C444 74 458 84 462 104 Z" fill="var(--paper)" />
        <path d="M422 104 C422 112 438 112 438 104" />
        <path d="M396 124 L386 136 M430 120 L430 136 M464 124 L474 136" strokeWidth="1.6" strokeDasharray="2 6" />

        {/* plant on a little side table (left) */}
        <path d="M58 318 L120 316" />
        <path d="M64 318 L60 386 M114 317 L118 386 M68 350 L110 349" />
        <path d="M70 284 L108 283 L102 316 L76 316 Z" fill="var(--paper)" />
        <path d="M74 296 L104 295 M76 306 L101 305" strokeWidth="1.5" />
        <path d="M89 283 C88 252 84 226 90 196" />
        <path d="M89 262 C74 258 62 244 66 228 C80 232 88 246 89 262 Z" fill="var(--paper)" />
        <path d="M89 244 C104 238 116 222 112 206 C98 210 90 226 89 244 Z" fill="var(--paper)" />
        <path d="M88 222 C76 214 70 198 76 184 C88 192 92 206 88 222 Z" fill="var(--paper)" />
        <path d="M90 200 C96 190 108 184 116 186 C112 196 102 202 90 200 Z" fill="var(--paper)" />

        {/* left chair (facing the table) */}
        <path d="M150 214 C146 240 150 272 156 300" />
        <path d="M150 214 C158 208 170 210 172 218 C176 240 174 268 170 296" />
        <path d="M150 300 C170 296 210 296 236 300 C240 306 236 312 230 313 C206 314 172 314 152 312 C146 310 146 302 150 300 Z" fill="var(--paper)" />
        <path d="M156 313 L150 388 M226 313 L234 388" />
        <path d="M156 352 L230 350" strokeWidth="1.8" />

        {/* right chair (facing the table) */}
        <path d="M710 214 C714 240 710 272 704 300" />
        <path d="M710 214 C702 208 690 210 688 218 C684 240 686 268 690 296" />
        <path d="M710 300 C690 296 650 296 624 300 C620 306 624 312 630 313 C654 314 688 314 708 312 C714 310 714 302 710 300 Z" fill="var(--paper)" />
        <path d="M704 313 L710 388 M634 313 L626 388" />
        <path d="M704 352 L630 350" strokeWidth="1.8" />

        {/* the long table */}
        <path d="M238 252 C330 249 520 249 620 252 L621 266 C520 268 330 268 238 266 Z" fill="var(--paper)" />
        <path d="M262 266 L258 388 M596 267 L602 388" />
        <path d="M282 266 L280 372 M576 267 L580 372" strokeWidth="1.8" />
        <path d="M262 330 L596 330" strokeWidth="1.6" strokeDasharray="1 7" />

        {/* stack of papers */}
        <path d="M300 250 L372 249 L373 244 L301 245 Z" fill="var(--paper)" />
        <path d="M304 245 L368 243 L370 238 L306 240 Z" fill="var(--paper)" />
        <path d="M298 240 L366 236 L368 231 L300 235 Z" fill="var(--paper)" />
        {/* a sheet sliding off the edge */}
        <path d="M548 251 C572 250 590 252 598 260 C604 268 602 284 592 296 C586 288 580 274 566 266" fill="var(--paper)" />
        <path d="M584 272 L594 268 M580 280 L590 278" strokeWidth="1.4" />

        {/* laptop, seen from the back */}
        <path d="M410 250 L486 250" />
        <path d="M414 250 L404 192 C428 190 466 190 490 192 L482 250 Z" fill="var(--paper)" />
        <circle cx="446" cy="220" r="5" strokeWidth="1.8" />

        {/* coffee cups with steam */}
        <path d="M262 218 L266 250 L290 250 L294 218 Z" fill="var(--paper)" />
        <path d="M294 225 C306 224 306 242 291 242" />
        <path d="M272 208 C266 198 280 192 274 180" strokeWidth="1.8" />
        <path d="M284 208 C278 198 292 192 286 182" strokeWidth="1.8" />
        <path d="M512 222 L515 250 L537 250 L540 222 Z" fill="var(--paper)" />
        <path d="M512 228 C500 228 500 244 514 243" />
        <path d="M524 212 C518 202 532 196 526 186" strokeWidth="1.8" />

        {/* pencil and a little notebook */}
        <path d="M380 249 L402 238" strokeWidth="2" />
        <path d="M400 239 L404 237" strokeWidth="3.4" />

        {/* side table (right) with books and a mug */}
        <path d="M742 330 C752 326 790 326 798 330 C798 336 744 338 742 330 Z" fill="var(--paper)" />
        <path d="M752 335 L748 388 M790 335 L794 388" />
        <path d="M748 326 L792 324 L792 316 L750 318 Z" fill="var(--paper)" />
        <path d="M752 316 L786 312 L787 305 L753 309 Z" fill="var(--paper)" />
        <path d="M762 305 L765 290 L779 290 L782 305" fill="var(--paper)" />
        <path d="M780 294 C788 293 788 302 781 302" strokeWidth="1.8" />
      </g>

      {/* the little note with an arrow, like a scribble in the margin */}
      <g className="doodle-note">
        <text x="612" y="140">where the team</text>
        <text x="612" y="162">meets and talks</text>
        <path
          d="M640 172 C628 196 600 214 560 226"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path d="M570 216 L558 227 L573 232" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
