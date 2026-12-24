# Jungle Jam

A party game for 2 to 4 frogs, played on a TV with phones as controllers.

1. Open https://kylemackayross.github.io/jungle-jam/ on the TV browser and press **Use this screen as the TV**.
2. Everyone else scans the QR code (or goes to the same address and types the 4-letter room code) and picks a name.
3. The first player to join is the captain and starts the show from their phone.

Tango the toucan hosts. Each game hands out stars by finishing place (4 for first, 3 for second, 2 for third):

- **Fly Snatch**: wait for the fly to land, then flick your tongue. Too early and you're dizzy.
- **Paddle Dash**: tap your big button as fast as you can to paddle your lily pad to the finish.
- **Flower Power**: watch the flowers light up, then hop the same pattern. One wrong hop and you're in the water.
- **Critter Count**: bugs parade along the log. Count the ones Tango asks about.
- **Fizz Pop**: a fizzing pineapple lands on someone. Tap to throw it on. Whoever is holding it when it pops gets juiced.

Most stars at the end wins the crown.

## How it works

It's a static site, so it runs on GitHub Pages with no server of its own. The TV runs the game and the phones send their button presses. They sync through the free public MQTT relay at `broker.hivemq.com`. Everything sent there is encrypted with a key made from the room code, so only people who know the code can read a room. The relay is a free test service with no uptime guarantee.

The TV draws the lagoon in 3D. If a TV struggles, press **3D: on** to switch to the flat version. Tango's voice comes from the browser's text-to-speech; Microsoft Edge's "Natural" voices sound best.

To try several players on one computer, open extra tabs with `?as=2`, `?as=3` and so on at the end of the address.

## Credits

- [Three.js](https://threejs.org/) r149, MIT licence, in `vendor/three.min.js` (see `vendor/THREE-LICENSE.txt`).
- [MQTT.js](https://github.com/mqttjs/MQTT.js), MIT licence, in `vendor/mqtt.min.js` (see `vendor/MQTT-LICENSE.md`).
- qrcode-generator by Kazuhiko Arase, MIT licence, in `vendor/qrcode.js`.
