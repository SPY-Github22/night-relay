# Night Relay

A six-chart lighthouse puzzle. Rotate mirrors to send a beam through every buoy and into the harbor.

Open `index.html` in a browser. The game works offline and has no dependencies. Click or tap a mirror to turn it, or use Tab and Enter or Space. The numbered buttons let you play the charts in any order. Completed charts, best scores, your last chart, and the optional sound setting are saved in the browser when local storage is available.

The sea chart and beam are drawn with Canvas. The chart controls are standard HTML buttons, and the beam respects your system’s reduced-motion setting. To edit or add a chart, change the grid in `levels.js`. The number under the map is calculated from the starting layout.
