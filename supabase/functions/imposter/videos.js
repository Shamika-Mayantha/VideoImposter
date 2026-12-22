// category|type|YouTube id|start second|name shown at the reveal (hints may not use words from it)
// The crew and the impostor get two clips of the same type, so every type needs at least two.
// Never give one type two versions of the same meme: the round would have no impostor.
export const VIDEOS = `
Animals|cats|J---aiyznGQ|0|Keyboard Cat
Animals|startled|mfhBM_Yay6w|0|Dramatic Chipmunk
Animals|cats|Q0W0MR6Ybgk|0|Epic Cat Jump Fail (Sail)
Animals|cats|INscMGmhmX4|0|The Original Grumpy Cat
Animals|dogs|nGeKSiCQkPw|0|Ultimate Dog Tease
Animals|dogs|3GRSbr0EYYU|0|Fenton! The Richmond Park Dog
Animals|screamers|nlYlNF30bVg|0|Goats Screaming Like Humans
Animals|screamers|SIaFtAKnqBU|0|The Screaming Sheep
Animals|cats|2ltYuVvBLa8|0|Surprised Kitty
Animals|cats|NUYvbT6vTPs|10|Cat Vibing to Ievan Polkka
Animals|startled|93hq0YU3Gqk|0|Sneezing Baby Panda
Animals|dogs|qXo3NFqkaRM|0|Husky Says I Love You
Animals|dancing birds|CEQuDyuQFKE|10|Cockatoo Loves Elvis
Animals|slow movers|Tcx6YyXvvRI|0|Penguin Bloopers
Animals|startled|8d6voO-na6w|0|Scared Red Panda
Animals|dancing birds|qTl1asCDOgs|5|Parrot Dancing Gangnam Style
Animals|slow movers|ba7rRfKIHxU|0|Sloth Crossing the Street
Animals|cats|Qit3ALTelOo|20|The Mean Kitty Song
Caught on camera|kids|_OBlgSz8sSM|0|Charlie Bit My Finger
Caught on camera|kids|txqiwrbYGrs|5|David After Dentist
Caught on camera|big reactions|OQSNhk5ICTI|60|Double Rainbow
Caught on camera|news|EzNhaLUT520|10|Hide Yo Kids, Hide Yo Wife
Caught on camera|news|ydmPh4MXT3g|0|Ain't Nobody Got Time for That
Caught on camera|news|KikI_ttYzC4|0|Not Today! It's Poppin!
Caught on camera|kids|Mh4f9AYRCZY|0|Children Interrupt BBC Interview
Caught on camera|kids|RP4abiHdQpc|10|Baby Laughing at Ripping Paper
Caught on camera|big reactions|O57qrk4qakU|60|Ghost Girl in the Elevator Prank
Caught on camera|showmen|9rXb8z5VYI4|0|Salt Bae
Caught on camera|news|W45DRy7M1no|120|Boom Goes the Dynamite
Fails|falls|STbhaqsBJB0|0|Grape Lady Falls
Fails|falls|cIwTYL1fwJk|0|Scarlet Takes a Tumble
Fails|falls|BEtIoGQxqQs|0|Afro Ninja
Fails|treadmills|XanTpm8dxMU|10|Treadmill Falls Apart
Fails|treadmills|Q5w3PKvPVW0|0|Treadmill Fail
Fails|treadmills|9VBjmumIffM|0|Treadmill Fail During an Interview
Caught on camera|showmen|Jx_NjpeBqQw|5|Turkish Ice Cream Tricks
Songs and dances|odd singers|dQw4w9WgXcQ|0|Never Gonna Give You Up
Songs and dances|odd singers|Cqd1Gvq-RBY|10|Numa Numa
Songs and dances|odd singers|oavMtUWDBTM|10|Mr. Trololo
Songs and dances|dance crazes|dMH0bHeiRNg|60|Evolution of Dance
Songs and dances|odd singers|EwTZ2xpQwpA|15|Chocolate Rain
Songs and dances|dance crazes|9bZkp7q19f0|60|Gangnam Style
Songs and dances|animal songs|jofNR_WkoCE|45|What Does the Fox Say?
Songs and dances|dance crazes|j9V78UbdzWI|20|Coffin Dance
Songs and dances|odd singers|pHXDMe6QV-U|10|Epic Sax Guy
Songs and dances|animal songs|cE0wfjsybIQ|60|Crab Rave
Songs and dances|dance crazes|4hpEnLtqUDg|0|Harlem Shake, Army Edition
Songs and dances|odd singers|NfuiB52K7X8|0|Pen Pineapple Apple Pen
Songs and dances|odd singers|kfVsfOSbJY0|40|Friday by Rebecca Black
Songs and dances|dance crazes|HMUDVMiITOU|45|Turn Down for What
Songs and dances|odd dancers|o-50GjySwew|60|Prancercise
Songs and dances|odd dancers|dBbrpemT7k8|20|Evian Dancing Babies
Songs and dances|odd dancers|-8H4GKg-mYQ|40|Techno Viking
Songs and dances|news remixes|hMtZfW2z9dw|0|Bed Intruder Song
Songs and dances|news remixes|bFEoMO0pc7k|20|Ain't Nobody Got Time for That (Remix)
Cartoons and sketches|loops|2yJgwwDcgV8|0|Nyan Cat
Cartoons and sketches|loops|ZZ5LpwO-An4|10|HEYYEYAAEYAAAEYAEYAA (He-Man)
Cartoons and sketches|parodies|U9t-slLl30E|30|Seagulls! Bad Lip Reading of Star Wars
Cartoons and sketches|talking animals|kZUPCB9533Y|0|Llamas with Hats
Cartoons and sketches|talking animals|CsGYh8AacgY|20|Charlie the Unicorn
Cartoons and sketches|loops|eRBOgtp0Hac|10|Peanut Butter Jelly Time
Cartoons and sketches|loops|EIyixC9NsLI|0|Badger Badger Badger
Cartoons and sketches|parodies|Tx1XIm6q4r4|15|Potter Puppet Pals: The Mysterious Ticking Noise
Cartoons and sketches|talking animals|MtN1YnoL46Q|10|The Duck Song
Cartoons and sketches|tv cartoons|t0rY2yXagsk|0|Is This the Krusty Krab?
Cartoons and sketches|tv cartoons|uSlB4eznXoA|5|Family Guy: Bird Is the Word
Cartoons and sketches|gaming|mLyOj_QD4a4|80|Leeroy Jenkins
Cartoons and sketches|gaming|gvdf5n-zI14|0|nope.avi
Caught on camera|showmen|owGykVbfgUE|0|Old Spice: The Man Your Man Could Smell Like
Cartoons and sketches|tv cartoons|FqtEi_aqGX0|0|Family Guy: Grape Lady
`.trim().split('\n').map(l => { const [cat, type, id, start, title] = l.split('|'); return { cat, type, id, start: +start, title }; });
