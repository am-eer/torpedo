### todo:
- make frontend
    - move ship during turn
        - player clicking on their own ship during their turn needs to see a 1 tile radius of green tiles the player can move to
        - player should only be able to move to water tiles
    - place logic
        - move constants into web/globals, maybe use vite env vars
        - check if validation.ts needs to be moved back into server
        - use dnd lib for drag n drop, instead of AI's code
        - bug: things are draggable as if they are images
- add websockets
- add DB & auth

### ideas:
- player can choose between attacking the enemy or moving a ship by one tile

### prompts:
- drag n drop UI
    - implement a drag and drop feature for users to drag ships from Shipyard component into the Board component
    - both before and after a ship is dragged and dropped, single click on any of its tile must rotate it, and double click on any of its tile must place a fuel tile. if fuel count is exceeded, oldest tile needs to be removed
    - once a ship is within the boundary of the Board component, it needs to snap to the grid both when moved and when dropped within the grid
    - after dropping a ship on the Board component or after rotating a ship already on the board, if position is invalid, mark the ship with a red border. validate position of a ship on the Board component based on these rules:
        - all tiles need to be inside the board's grid
        - no overlap with other ships
    - every positional update must update the state variable of Shipyard component, called placements, in a way that conforms with @torpedo/shared/types.ts/PlaceReqBodyBuilder while ships are still being placed
