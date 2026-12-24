// What every building is called, and one line about it.
export const HOUSES = `Pillow Cottage|The bed has been made once, by accident.
Later House|The owner will tell you about it later.
The Snoozery|Four alarm clocks, none of them wound.
Slipper Lodge|Shoes were tried here in spring. They pinched.
Half Past Ten|Breakfast is served whenever that is.
Yawning Gable|It is catching. Do not look at it too long.
Blanket End|Home of the longest blanket in the valley.
The Second Nap|The first one was only practice.
Crumb Corner|Somebody was going to sweep.
Kettle Rest|The kettle is on. Nobody will get up for it.
Duvet Hall|Three floors, all of them soft.
Mitten House|Forty-one mittens, no pairs.
Tomorrow's|Whatever it is, it happens tomorrow.
Cocoa Nook|Marshmallows count as lunch here.
The Long Weekend|It began in 1974.
Dozing Pine|The tree was here first and has not moved either.
Sofa Manor|The good cushion is taken.
Nutmeg House|Smells of biscuits. There are no biscuits left.
Quiet Please|The snoring is from next door.
Woolly End|Knitted by the whole family, never finished.
The Unswept Step|The snow will go by itself in April.
Honey Loaf|The bread is resting. So is the baker.
Button Cottage|Every coat in this house is missing one.
Lie-In Lodge|Nobody has seen its morning side.
Feather House|A pillow fight ended in a draw, then a nap.
Marmalade|Named after the cat, who runs the place.
Tinsel Top|Decorated in 1988 and simply left up.
Slow Lane|The post arrives, and is admired from the window.
Gingerbread Rest|The door is real. The rest has been nibbled.
Hush Cottage|The clock was asked to stop ticking.
Teapot House|One more cup, then definitely something.
The Idle Hour|There are twenty-four of them a day.
Snowed Inn|Not an inn. Not snowed in. Says it is anyway.
Candlewick|Bedtime is whenever the candle says.
Cosy Nook|There was a plan for today. It has been cancelled.
Buttered Crumpet|Best eaten lying down.
Sleepy Hollow Lane|Three sheep live here, already counted.
The Armchair|A house built round one very good chair.
Robin's Rest|The robin does most of the work.
Hot Water Bottle|Warm at one end.
Plum House|The pudding has been resting since October.
Dawdle Cottage|It takes an hour to reach the gate.
Lantern Lodge|The lights are on. Everybody is asleep.
The Postponed|The housewarming is next year.
Humbug Hall|Only the sweets. They are very cheerful.
Fireside|Someone is about to put on another log.
Soft Landing|The snowdrift by the window is there on purpose.
Pudding Gate|Closed on Mondays, and on the other days.
Mulberry Nap|The hammock stays up all winter.
Ivy and Idle|Ivy grows. Idle does not.
The Warm Side|Both sides claim to be it.
Cardigan House|Every chair is wearing one.
Lullaby End|The piano knows one song, and it is slow.
Not Today|A sign on the door, and a way of life.
Chestnut Cottage|Roasting nicely, both chestnuts and feet.
Biscuit Tin|There is sewing in it. There always is.
Whistle House|It is only the wind, and it is on holiday too.
Acorn Lodge|Saving energy for winter. Any winter.
Sugar Gable|The icicles are for decoration. So are the tools.
Moonlight|Nobody here has met the morning.
Drowsy Drift|The snowman has the best view, and the hat.
Old Slippers|New slippers were considered and slept on.
The Last Yawn|It never is.
Easy Does It|And it does it tomorrow.
Peppermint|One stripe painted. The other is planned.
Cloud Nine|Eight others were too much effort.`.split('\n').map((l) => l.split('|'));
export const SHOP_LINES = ['Bread is baked when it feels ready.', 'One cocoa, then a lie-down. It is the whole menu.', 'Every toy has been tested by nobody.', 'Sweets sold by the handful, or not at all.', 'The candles took the day off.', 'One scarf in the window, due in spring.', 'Your parcel is on its way to being on its way.', 'Mostly bedtime stories. The endings are missing.'];
const STALLS = [['Roast Chestnuts', 'They roast themselves if you wait.'], ['Warm Mittens', 'Left hands this week, right hands next.'], ['Gingerbread', 'The gingerbread men have downed tools.'], ['Mulled Apple', 'Stirred once a day, for show.'], ['Glass Baubles', 'Please do not make them jump.'], ['Wooden Toys', 'The tops spin. The seller does not.'], ['Hot Pretzels', 'Too twisted to rush.'], ['Honey and Jam', 'Supplied by bees, who are also off.'], ['Paper Stars', 'Folded in one sitting. A long one.'], ['Candy Canes', 'Something to lean on.']];
const ONE = {
  chapel: ['The Little Chapel', 'The bell rings at noon, or a bit after two.'], inn: ['The Oversleep Inn', 'Check-out is whenever you wake up.'], workshop: ["Santa's Workshop", 'The elves are on a break. It is a long one.'],
  station: ["Wajiha's Town Station", 'The 4:15 goes round and round, and nowhere else.'], 'rink fence': ['The Ice Rink', 'Falling over is a fine way to have a sit-down.'], ice: ['The Ice Rink', 'Falling over is a fine way to have a sit-down.'],
  carousel: ['The Carousel', 'The only one in town who does any turning.'], 'big tree': ['The Big Tree', 'Eighteen metres tall. It grew without being asked.'],
  'cable car station': ['The Cable Car', 'Why climb a mountain when you can sit up it?'], 'mountain hut': ['The Top', 'Lovely view. Best seen lying down.'], 'cable car pylon 1': ['The Cable Car', 'Why climb a mountain when you can sit up it?'], 'cable car pylon 2': ['The Cable Car', 'Why climb a mountain when you can sit up it?'],
};
export function about(who, plots, shops) {
  if (!who) return null;
  if (ONE[who.name]) return ONE[who.name];
  if (who.name.startsWith('stall ')) return STALLS[+who.name.slice(6) % STALLS.length];
  if (who.name.startsWith('shop ')) { const i = shops.findIndex((s) => 'shop ' + s.name === who.name); return [shops[i].name, SHOP_LINES[i]]; }
  if (who.name.startsWith('house ')) { const t = 'ABECDF'.indexOf(who.name.slice(6)), p = plots.filter((q) => q.type === t)[who.i]; return HOUSES[plots.indexOf(p) % HOUSES.length]; }
  return null;
}
