// Rest areas with chargers on the I-95 / New Jersey Turnpike drive, listed north to south.
// Food and hours, checked Dec 26, 2026: NJ Turnpike Authority; Maryland Transportation Authority (its Sept-Nov 2026
// schedule); Delaware from 2026 traveler reviews, because the state's own list is out of date.
// Charger locations and Google place IDs: Google Maps listings, same date.
// Hours are [open, close] on a 24-hour clock, Sunday first. null = closed, undefined = not listed.
export const CHECKED = 'Dec 26, 2026';
const H24 = [0, 24];
const daily = (o, c) => Array(7).fill([o, c]);
const always = daily(0, 24);
const split = (monThu, friSun) => [friSun, monThu, monThu, monThu, monThu, friSun, friSun];
const noSunday = (o, c) => [null, ...Array(6).fill([o, c])];
const f = (name, hours, minor) => ({ name, hours, minor });

// lat/lon are the chargers themselves, not the plaza building.
const NJ = [
  { id: 'lombardi', name: 'Vince Lombardi', dir: 'NS', mp: 116, town: 'Ridgefield', lat: 40.8228201, lon: -74.0309699, stalls: 8,
    chargers: [{ op: 'Applegreen', place: 'ChIJzXnjbiD4wokRgDTfxAAhk7E' }],
    food: [f('Shake Shack', [undefined, [8,22],[8,22],[8,22],[8,22],[8,23],[8,23]]), f('Pret A Manger', always), f("Dunkin'", daily(5,19)), f("Auntie Anne's / Cinnabon", daily(11,20)), f('Popeyes', daily(10,20)), f('Travel Mart', daily(7,22), 1)] },
  { id: 'hamilton', name: 'Alexander Hamilton', dir: 'S', mp: 111.6, town: 'Secaucus', lat: 40.7706127, lon: -74.0653184,
    chargers: [{ op: 'Applegreen', place: 'ChIJjSyIoKhXwokRzXqvWAh_-mU' }],
    food: [f('Starbucks'), f('APlus store', undefined, 1)] },
  { id: 'edison', name: 'Thomas Edison', dir: 'S', mp: 92.9, town: 'Woodbridge', lat: 40.5599187, lon: -74.2642402,
    chargers: [{ op: 'Applegreen', place: 'ChIJ3910Q_-0w4kRceFit1n2gWY' }],
    note: "Google Maps lists a charger here, but the Turnpike Authority's site doesn't. Don't count on it.",
    food: [f('Chick-fil-A', noSunday(6.5,22.5)), f('Pret A Manger', daily(6,21)), f('Burger King', always), f('Starbucks', always), f("Auntie Anne's", daily(10,19)), f('Z Market', daily(7,23), 1)] },
  { id: 'cleveland', name: 'Grover Cleveland', dir: 'N', mp: 92.9, town: 'Woodbridge', lat: 40.5561572, lon: -74.2642223, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJJW8-DgC1w4kRhg43A1am4fk' }],
    food: [f('Popeyes', split([10,21],[10,22])), f("Nathan's Famous", split([9,18],[9,20])), f('Starbucks', always), f("Auntie Anne's", daily(11,17)), f('ReFRESH & Co.', always, 1)] },
  { id: 'kilmer', name: 'Joyce Kilmer', dir: 'N', mp: 78.7, town: 'East Brunswick', lat: 40.415926, lon: -74.444694, stalls: 8,
    chargers: [{ op: 'Applegreen', place: 'ChIJk2u7WwTFw4kRdiEqwGYXH24' }],
    food: [f('Shake Shack', split([9,23],[9,24])), f('Popeyes', split([11,19],[10,21])), f("Nathan's Famous", split([11,17],[11,18])), f("Dunkin'", always), f('Applegreen store', undefined, 1)] },
  { id: 'pitcher', name: 'Molly Pitcher', dir: 'S', mp: 71.7, town: 'Cranbury', lat: 40.3225202, lon: -74.4869187, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJ7-DgOu7bw4kR9WIc6XOkV6g' }],
    food: [f('Chick-fil-A', noSunday(8,22)), f('Panda Express', split([9,22],[9,23])), f('Shake Shack', daily(8,24)), f('Starbucks', always), f('Subway', split([11,16],[11,19])), f('Applegreen store', always, 1)] },
  { id: 'stockton', name: 'Richard Stockton', dir: 'S', mp: 58.7, town: 'Hamilton Twp.', lat: 40.177067, lon: -74.631792, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJXVorBHtewYkRQannzD15_W0' }],
    food: [f("Auntie Anne's", split([11,18],[11,19])), f('Burger King', always), f("Nathan's Famous", split([11,18],[11,19])), f("Dunkin'", split([5,19],[5,20])), f('ZMarket', always, 1)] },
  { id: 'wilson', name: 'Woodrow Wilson', dir: 'N', mp: 58.7, town: 'Hamilton Twp.', lat: 40.175724, lon: -74.6302223, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJgfNjRHpewYkRWNlO54Eb2lY' }],
    food: [f('Burger King', always), f('Panda Express', split([9,20],[9,22])), f("Dunkin'", split([5,19],[5,20])), f('Subway', daily(10,20)), f('Applegreen store', [H24,[0,23],[7,23],[7,23],[7,23],H24,H24], 1)] },
  { id: 'cooper', name: 'James Fenimore Cooper', dir: 'N', mp: 39.4, town: 'Mount Laurel', lat: 39.9808299, lon: -74.8870214, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJqzEJ-hZKwYkRTK22FNTLC0s' }],
    food: [f('Burger King', always), f("Auntie Anne's", split([10,19],[10,21])), f('Popeyes', split([11,18],[10,20])), f('Starbucks', split([5,20],[5,21])), f('Applegreen store', always, 1)] },
  { id: 'whitman', name: 'Walt Whitman', dir: 'S', mp: 30.2, town: 'Cherry Hill', lat: 39.8864898, lon: -75.0019722, stalls: 8,
    chargers: [{ op: 'Applegreen', place: 'ChIJu22zIpDMxokRw3Qc8rE4hVs' }],
    food: [f('Popeyes', split([11,18],[11,19])), f('Starbucks', always), f('Shake Shack', daily(9,22)), f('Applegreen store', always, 1)] },
  { id: 'barton', name: 'Clara Barton', dir: 'S', mp: 5.4, town: 'Oldmans Twp.', lat: 39.6980945, lon: -75.3960701,
    chargers: [{ op: 'Applegreen', place: 'ChIJq6LJMC4ex4kRyFTj5bkJemg' }],
    food: [f('Burger King', always), f('Chick-fil-A', noSunday(8,22)), f("Auntie Anne's", daily(9,20)), f("Dunkin'", split([5,21],[5,20])), f('Applegreen store', always, 1)] },
  { id: 'fenwick', name: 'John Fenwick', dir: 'N', mp: 5.4, town: 'Oldmans Twp.', lat: 39.695633, lon: -75.3971445, stalls: 4,
    chargers: [{ op: 'Applegreen', place: 'ChIJl4XrTjAex4kRywAmupa-dtQ' }],
    food: [f('Burger King'), f("Nathan's Famous"), f("Auntie Anne's"), f("Dunkin'"), f('Applegreen store', undefined, 1)] },
];

const oldMd = "The EV Institute chargers are older and slow, with poor reviews on Google. Have a backup.";
const fall = 'Hours are from the fall schedule and may have changed.';
const SOUTH = [
  { id: 'biden', name: 'Biden Welcome Center', state: 'DE', dir: 'NS', mp: 5, town: 'Newark', lat: 39.6622923, lon: -75.6909222, stalls: 12,
    chargers: [{ op: 'Applegreen', place: 'ChIJg5vkTGEHx4kRWHbqppQpV0s' }],
    food: [f('Burger King'), f('Popeyes'), f('Panda Express'), f('Pret A Manger'), f('Starbucks'), f('Carvel')] },
  { id: 'chesapeake', name: 'Chesapeake House', state: 'MD', dir: 'NS', mp: 97, town: 'North East', lat: 39.6121261, lon: -76.0095215,
    chargers: [{ op: 'EV Institute', place: 'ChIJSx1dXwu5x4kRUzTB3MWgkOk' }, { op: 'Tesla', teslaOnly: 10 }], note: oldMd, foodNote: fall,
    food: [f("Wendy's", daily(6,22)), f('KFC / Pizza Hut', daily(10,22)), f('Earl of Sandwich', [[10,20],[11,19],[11,19],[11,19],[10,20],[10,20],[10,20]]), f("Peet's Coffee", daily(6,21)), f("Auntie Anne's", daily(11,19)), f('Market', always, 1)] },
  { id: 'mdhouse', name: 'Maryland House', state: 'MD', dir: 'NS', mp: 82, town: 'Aberdeen', lat: 39.4980687, lon: -76.2318473,
    chargers: [{ op: 'EV Institute', place: 'ChIJFQzefzbDx4kRBuvz9reOIQo' }, { op: 'Tesla', teslaOnly: 8 }], note: oldMd, foodNote: fall,
    food: [f("Wendy's", daily(6,22)), f("Dunkin'", daily(6,22)), f("Jerry's Subs & Pizza", daily(11,21)), f('Phillips Seafood', daily(11,18)), f("Nathan's Famous", split([10,21],[6,21])), f('Currito', [[10,22],[11,19],[11,19],[11,21],[11,21],[10,22],[10,22]]), f("Auntie Anne's"), f('Market', always, 1)] },
];
export const STOPS = [...NJ.map((s) => ({ state: 'NJ', ...s })), ...SOUTH];
