### todo
- frontend
    - oblong shipyard when only 1 of each ship is vertical + scrollbar appears + buttons are compressed (looks bad)
    - top navbar with Torpedo logo and pause/settings button
    - move constants into web/globals, maybe use vite env vars
    - move ship during turn
        - player clicking on their own ship during their turn needs to see a 1 tile radius of green tiles the player can move to
        - player should only be able to move to water tiles
- fullstack
    - use ShipInstance shape for tracking placements throughout server & web
    - add websockets
    - add DB & auth

### bugs
- same layout may get chosen twice 1 after another on random btn press
- things are draggable as if they are images (possibly only on firefox)

### ideas
- player can choose between attacking the enemy or moving a ship by one tile
