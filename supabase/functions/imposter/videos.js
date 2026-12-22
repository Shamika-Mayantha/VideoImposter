// category|YouTube id|start second|name shown at the reveal (hints may not use words from it)
// Never list two versions of the same meme in one category: the round would have no impostor.
export const VIDEOS = `
Animals|J---aiyznGQ|0|Keyboard Cat
Animals|mfhBM_Yay6w|0|Dramatic Chipmunk
Animals|Q0W0MR6Ybgk|0|Epic Cat Jump Fail (Sail)
Animals|INscMGmhmX4|0|The Original Grumpy Cat
Animals|nGeKSiCQkPw|0|Ultimate Dog Tease
Animals|3GRSbr0EYYU|0|Fenton! The Richmond Park Dog
Animals|nlYlNF30bVg|0|Goats Screaming Like Humans
Animals|SIaFtAKnqBU|0|The Screaming Sheep
Animals|2ltYuVvBLa8|0|Surprised Kitty
Animals|NUYvbT6vTPs|10|Cat Vibing to Ievan Polkka
Animals|93hq0YU3Gqk|0|Sneezing Baby Panda
Animals|qXo3NFqkaRM|0|Husky Says I Love You
Animals|CEQuDyuQFKE|10|Cockatoo Loves Elvis
Animals|Tcx6YyXvvRI|0|Penguin Bloopers
Animals|8d6voO-na6w|0|Scared Red Panda
Animals|qTl1asCDOgs|5|Parrot Dancing Gangnam Style
Animals|ba7rRfKIHxU|0|Sloth Crossing the Street
Animals|Qit3ALTelOo|20|The Mean Kitty Song
Caught on camera|_OBlgSz8sSM|0|Charlie Bit My Finger
Caught on camera|txqiwrbYGrs|5|David After Dentist
Caught on camera|OQSNhk5ICTI|60|Double Rainbow
Caught on camera|EzNhaLUT520|10|Hide Yo Kids, Hide Yo Wife
Caught on camera|ydmPh4MXT3g|0|Ain't Nobody Got Time for That
Caught on camera|KikI_ttYzC4|0|Not Today! It's Poppin!
Caught on camera|Mh4f9AYRCZY|0|Children Interrupt BBC Interview
Caught on camera|RP4abiHdQpc|10|Baby Laughing at Ripping Paper
Caught on camera|O57qrk4qakU|60|Ghost Girl in the Elevator Prank
Caught on camera|9rXb8z5VYI4|0|Salt Bae
Caught on camera|W45DRy7M1no|120|Boom Goes the Dynamite
Fails|STbhaqsBJB0|0|Grape Lady Falls
Fails|cIwTYL1fwJk|0|Scarlet Takes a Tumble
Fails|BEtIoGQxqQs|0|Afro Ninja
Fails|XanTpm8dxMU|10|Treadmill Falls Apart
Fails|Q5w3PKvPVW0|0|Treadmill Fail
Fails|9VBjmumIffM|0|Treadmill Fail During an Interview
Fails|Jx_NjpeBqQw|5|Turkish Ice Cream Tricks
Songs and dances|dQw4w9WgXcQ|0|Never Gonna Give You Up
Songs and dances|Cqd1Gvq-RBY|10|Numa Numa
Songs and dances|oavMtUWDBTM|10|Mr. Trololo
Songs and dances|dMH0bHeiRNg|60|Evolution of Dance
Songs and dances|EwTZ2xpQwpA|15|Chocolate Rain
Songs and dances|9bZkp7q19f0|60|Gangnam Style
Songs and dances|jofNR_WkoCE|45|What Does the Fox Say?
Songs and dances|j9V78UbdzWI|20|Coffin Dance
Songs and dances|pHXDMe6QV-U|10|Epic Sax Guy
Songs and dances|cE0wfjsybIQ|60|Crab Rave
Songs and dances|4hpEnLtqUDg|0|Harlem Shake, Army Edition
Songs and dances|NfuiB52K7X8|0|Pen Pineapple Apple Pen
Songs and dances|kfVsfOSbJY0|40|Friday by Rebecca Black
Songs and dances|HMUDVMiITOU|45|Turn Down for What
Songs and dances|o-50GjySwew|60|Prancercise
Songs and dances|dBbrpemT7k8|20|Evian Dancing Babies
Songs and dances|-8H4GKg-mYQ|40|Techno Viking
Songs and dances|hMtZfW2z9dw|0|Bed Intruder Song
Songs and dances|bFEoMO0pc7k|20|Ain't Nobody Got Time for That (Remix)
Cartoons and sketches|2yJgwwDcgV8|0|Nyan Cat
Cartoons and sketches|ZZ5LpwO-An4|10|HEYYEYAAEYAAAEYAEYAA (He-Man)
Cartoons and sketches|U9t-slLl30E|30|Seagulls! Bad Lip Reading of Star Wars
Cartoons and sketches|kZUPCB9533Y|0|Llamas with Hats
Cartoons and sketches|CsGYh8AacgY|20|Charlie the Unicorn
Cartoons and sketches|eRBOgtp0Hac|10|Peanut Butter Jelly Time
Cartoons and sketches|EIyixC9NsLI|0|Badger Badger Badger
Cartoons and sketches|Tx1XIm6q4r4|15|Potter Puppet Pals: The Mysterious Ticking Noise
Cartoons and sketches|MtN1YnoL46Q|10|The Duck Song
Cartoons and sketches|t0rY2yXagsk|0|Is This the Krusty Krab?
Cartoons and sketches|uSlB4eznXoA|5|Family Guy: Bird Is the Word
Cartoons and sketches|mLyOj_QD4a4|80|Leeroy Jenkins
Cartoons and sketches|gvdf5n-zI14|0|nope.avi
Cartoons and sketches|owGykVbfgUE|0|Old Spice: The Man Your Man Could Smell Like
Cartoons and sketches|FqtEi_aqGX0|0|Family Guy: Grape Lady
`.trim().split('\n').map(l => { const [cat, id, start, title] = l.split('|'); return { cat, id, start: +start, title }; });
