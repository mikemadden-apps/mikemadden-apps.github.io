# I-95 Chargers
A small installable web app for the 15 rest areas with chargers on the I-95 / New Jersey Turnpike drive between Washington and New York: live charger status, driving distance and food. No build step.

- Live status: Google Places API (New), using a key each person enters on their own device. The key is not in this repo.
- Distance: public OSRM server, no key.
- Food, hours and charger list: `data.js`, checked by hand on Dec 26, 2026.

After changing files, bump `CACHE` in `sw.js`.
