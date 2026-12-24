# Jungle Jam

A party game for 2 to 8 frogs, played on a TV with phones as controllers.

1. Open https://kylemackayross.github.io/jungle-jam/ on the TV browser and press **Use this screen as the TV**.
2. Everyone else scans the QR code (or goes to the same address and types the 4-letter room code) and picks a name.
3. The first player to join is the captain. They pick the length on their phone (quick: 3 games, full: 6, marathon: all 9) and start the show.

Tango the toucan hosts. Each game hands out stars by finishing place (4 for first, 3 for second, 2 for third, 1 for everyone else):

- **Fly Snatch**: wait for the fly to land, then flick your tongue. Too early and you're dizzy.
- **Paddle Dash**: tap your big button as fast as you can to paddle your lily pad to the finish.
- **Flower Power**: watch the flowers light up, then hop the same pattern. One wrong hop and you're in the water.
- **Critter Count**: bugs parade along the log. Count the ones Tango asks about.
- **Fizz Pop**: a fizzing pineapple lands on someone. Tap to throw it on. Whoever is holding it when it pops gets juiced.
- **Shell Shuffle**: a ladybird hides under one of four coconut shells, then they shuffle. Tap the colour her shell stops on. Fastest right answer gets a bonus.
- **Bubble Trouble**: tap to blow your bubble bigger. Every bubble has a secret popping size, so stop in time. Bubbles that survive score their size.
- **Glow Clock**: the firefly flashes for three seconds, then the lagoon goes dark. Keep counting and tap on the target second. Closest wins.
- **Fruit Frenzy**: fruit pops out of the water. Tap the matching colour first to grab it. Touch the puffer fish and you lose a point.

Most stars at the end wins the crown.

## Sound and music

Tango hosts in a big, booming announcer voice made with the browser's text-to-speech. Microsoft Edge's "Natural" voices sound best. If the TV's browser can't speak, Tango squawks along in toucan-speak and his words still show in his speech bubble.

The music is original and is made live in the browser, so there are no audio files. There's a laid-back groove in the lobby, a busier one during the games, a tense one for Fizz Pop and a drum roll before the winner is crowned. Glow Clock has no beat at all, so nobody can count along to it.

The **Music** and **Sound** buttons at the top right of the TV screen switch them off. The TV remembers the choice, and the Sound button turns red while sound is off.

## How it works

It's a static site, so it runs on GitHub Pages with no server of its own. The TV runs the game and the phones send their button presses. They sync through the free public MQTT relay at `broker.hivemq.com`. Everything sent there is encrypted with a key made from the room code, so only people who know the code can read a room. The relay is a free test service with no uptime guarantee.

The TV draws the lagoon in 3D and lowers the detail by itself if it runs slowly. If a TV can't draw 3D at all, the game falls back to a flat version.

To try several players on one computer, open extra tabs with `?as=2`, `?as=3` and so on at the end of the address.

## Credits

- [Three.js](https://threejs.org/) r149, MIT licence, in `vendor/three.min.js` (see `vendor/THREE-LICENSE.txt`).
- [MQTT.js](https://github.com/mqttjs/MQTT.js), MIT licence, in `vendor/mqtt.min.js` (see `vendor/MQTT-LICENSE.md`).
- qrcode-generator by Kazuhiko Arase, MIT licence, in `vendor/qrcode.js`.
