# Messages

## Warnings on the label

Warnings appear in amber boxes at the top of the Properties panel, and their number in the status bar. The label is still built and can be exported.

| Message | Cause | What to do |
|---|---|---|
| The symbol file could not be loaded. Refresh the library or pick another rarity. | The symbol file is missing from the library, or the server could not be reached | Refresh the library, or choose another rarity |
| The library has no mana symbols yet. Refresh the library to download them. | A mana row is used and the library was downloaded before version 0.3.0 | Refresh the library |
| The mana symbol X could not be loaded. Refresh the library. | The symbol file is missing from the library | Refresh the library, or choose another symbol |
| This set has no symbol in the library. | Neither mtg-vectors nor Scryfall has a symbol for the set | Use another set, or remove the symbol item |
| The set X has no symbol in the library. / The set X is not in the library. | A symbol item or symbol grid names a set without a symbol, or a code that is not a set | Check the set code |
| An uploaded symbol is no longer on the server. Pick another symbol. | The uploaded SVG of a symbol item was deleted | Upload it again, or choose another source |
| An uploaded symbol could not be loaded. | The uploaded file could not be read | Upload it again |
| No fonts are available. | The font list could not be loaded | Reload the page |
| The font could not be loaded. | The font file could not be downloaded | Reload the page, or choose another font |
| This symbol has no separate border, so two-tone prints it in one color. | Two-tone is on for a symbol drawn as a single shape | Use Detailed or Silhouette |
| The text is X mm, smaller than the Y mm minimum. Shorten the text, make the label larger or lower the minimum. | The text had to shrink below the minimum to fit its area | Shorten or remove lines, enlarge the text area or the label, or lower the minimum |
| An element is sunk deeper than the base allows; it keeps 0.2 mm of base under it. | Sunk is more than the base thickness minus 0.2 mm | Lower Sunk or thicken the base |
| The front and back are sunk deeper than the divider allows; 0.2 mm of plate is kept between them. | On a divider, the front and back depths add up to more than the thickness minus 0.2 mm | Lower one of the depths or make the divider thicker |
| Symbol (or Text) has no height, so it is not printed. Raise it or sink it into the base. | Above and Sunk are both 0 and Engrave is off | Give the element a height or a depth |
| The label could not be built: ... | An unexpected problem with a symbol or font file | Try another rarity, symbol style or font |

## Library refresh

Shown in the Refresh library window. The current library stays in use after every one of these.

| Message | Cause |
|---|---|
| could not download the symbols from GitHub: ... | GitHub could not be reached or refused the download (for example its limit of downloads per hour) |
| could not read the symbols download: ... | The download was cut off or damaged |
| the symbols download held no set symbols | The repository in `TOPLABEL_VECTORS_REPO` has no `svg/optimized/set` folder |
| could not download the set list from Scryfall: ... | Scryfall could not be reached |
| could not read the Scryfall set list: ... / the Scryfall set list was empty | Scryfall answered with something unexpected |
| could not download the mana symbols from Scryfall: ... / could not read the Scryfall mana symbols: ... / the Scryfall mana symbols could not be downloaded | Scryfall could not be reached or answered with something unexpected |
| the download is larger than expected | The download is over 400 MB |
| A library refresh is already running. | Someone else started a refresh; the window follows it |

Missing Scryfall icons do not stop a refresh; those sets show "No symbol".

## Drawer-stop validation

Invalid stop settings leave the previous design unchanged. Build errors block
printable export until the configuration is corrected.
Retained drawer depth and Peg hole diameter remain editable under
Assembly > Drawer stops even when an attempted enable is refused.

| Message | Action |
|---|---|
| Drawer stops need at least 15 mm retained depth and a peg hole diameter from 3.8 to 4.2 mm. | Choose values within those limits. |
| Drawer stops require anti-tip guides. Remove both pegs to withdraw the drawer. | Keep guides enabled, or disable stops before disabling guides. |
| Drawer stops need housing walls at least 3 mm thick to leave 1 mm below the tracks. | Increase Housing wall thickness or disable stops. |
| Drawer stop pads need a floor no thicker than 5 mm, space for the heads, and side and rear walls no thicker than 4.1 mm. | Reduce the affected thickness, or increase drawer width, depth or height. |
| Drawer stops do not leave enough travel or material at the track ends. Adjust retained depth, front edges, or housing depth. | Leave space for full closure and a solid front stop. |
| Drawer stops need more space above the tray: ... mm available; must exceed 0.3 mm. | Increase opening height or reduce tray height. The message shows the measured vertical gap. |
| Drawer stops cannot capture the rounded rim: 3 mm guide projection must exceed ... mm. | Reduce Tray fit clearance or tray outside radius so the guide overlaps the rim across lateral movement. |
| Drawer stops need tray walls at least ... mm thick; current wall is ... mm. | Increase Drawer construction > Wall thickness to the stated minimum. It is 2.75 mm at the default 0.35 mm tray fit clearance; divider clearance may require thicker walls. |
| Drawer stops need retained depth greater than ... mm to reach the guides; current retained depth is ... mm. | Increase Retained drawer depth past the stated threshold; front seating and rear rounding affect this limit. |
| Drawer stop peg engagement is ... mm; must exceed ... mm. | Reduce Tray fit clearance or increase Retained drawer depth. |
| Drawer stop peg tips have ... mm bottom clearance; need at least 0.15 mm. | Increase Tray fit clearance to at least 0.15 mm. |
| Drawer stop pads and peg heads need more height below the rear magnets. | Increase drawer height or reduce magnet size. |
| Rear divider slots overlap the drawer stop pads. Move the slots forward or reduce their height. | Keep rear grooves above or forward of the corner pads. |
| Drawer pull-out exceeds the stop travel of ... mm. | Reduce the saved pull-out value. |
| Drawer stops require usable guides. Anti-tip guides need space above the 0.3 mm tray gap, room behind the front, and clearance beside the divider. Use thicker tray walls (up to 4.1 mm), narrow or remove the divider, or disable drawer stops. | The built-in project's wide divider clears after increasing tray wall thickness to 4.1 mm. Other configurations may need housing height or front clearance changes; disabling guides requires disabling stops first. |
| ... contains drawer stop features and cannot be safely split. Use a larger build volume or disable drawer stops. | Select a larger printer, warning-only mode, or disable stops. |
| Could not build drawer stop pads and bores. / Drawer stop pads are not a closed mesh. / Could not cut drawer stop tracks in ... / Drawer stop tracks are not a closed mesh. | The geometry engine rejected the model; adjust the design and rebuild before export. |
| Drawer stops retain ... mm of the drawer. This short retention is not load-rated; secure the cabinet and test fit, anti-tip capture and strength with the intended contents. | Complete physical prototype checks before use. |

## Confirmations

| Question | Asked when |
|---|---|
| This label has changes that are not saved. Continue without saving? | Starting a new label, opening another one, opening a demo or signing out with unsaved changes |
| Reset this label to the default size, arrangement, depth and text? The chosen set stays. | Edit, Reset label to defaults (the arrangement is the default layout) |
| Delete the saved label "name"? This cannot be undone. | Deleting a saved label |
| Replace the saved layout "name"? / Replace the saved preset "name"? | Saving under a name that exists |
| Delete the saved layout "name"? / Delete the saved preset "name"? | Deleting a saved layout or preset |
| Delete the upload "name"? Labels that use it will show a warning. | Deleting an upload in Library, Uploads |

## Other messages

| Message | Cause |
|---|---|
| Enter a name. | Saving without a name |
| Enter a number of 0 or more | A number field in the Properties panel got text or a negative number; the old value stays |
| Width and height must be at least 5 mm, the base at least 0.2 mm, and the scale above 1%. | The Size dialog got values outside these limits |
| Nothing to undo / Nothing to redo | The undo or redo history is empty |
| Nothing to export | The label has no parts |
| Save the label first | Renaming a label that is not saved |
| This label is not saved | Deleting a label that is not saved |
| No saved labels yet | Opening when nothing is saved |
| Save the layout first | Make default for a Custom layout |
| Open a divider first | Save divider shape while a label is open |
| The back is shown for dividers | Back of the divider (2D) while a label is open |
| Choose a file. / Choose at least one set, land or watermark. | Uploading without a file; Export many with nothing ticked |
| The file is not an SVG image. / The SVG is larger than 2 MB. | Upload SVG symbol with a wrong or too large file |
| The file is not a font. Upload a TTF, OTF or WOFF file. / WOFF2 fonts cannot be used. Upload the TTF, OTF or WOFF file of the font. / The font is larger than 8 MB. | Upload font with a wrong or too large file |
| Uploads need the ManaWorks Forge server | Uploading in a page opened without the server |
| The library has no sets yet | Export many before the library is downloaded |
| Refresh the library first; the demo labels use its symbols | Opening the demos before the library is downloaded |
| That set is not in the library | A demo label's set is missing |
| Could not save in this browser | The page runs without a server and the browser refused to store data |
| Passwords need at least 8 characters. / The new passwords do not match. / The current password is wrong. | Changing the password |
| Wrong user name or password. / That user name is taken. / New accounts are turned off on this server. / Too many attempts. Try again in a few minutes. | Sign-in and sign-up |
| You are signed out. | The sign-in ended; the sign-in page opens |
| The server could not save the change. | The server could not write to its data folder (check the folder's owner) |
