# Write the phone story

Edit [es.txt](es.txt) or [en.txt](en.txt). The game reads these files directly.
Save the file, reload the game and replay an unlocked scene from Pause → Calls.
The two languages have separate dialogue and can have different lengths.
Keep the same bracketed call IDs. Their order here sets the reading order for
the writer. The game uses the fixed order in `src/sim/story.ts`.

```text
[staff] La vuelta corta
beto> Doblando en la panadería tenés tres clientes.
me> Cerró hace un mes.
beto> Sí. Los martes todavía está.
work> ¿Y el resto de la semana?
beto> Hacé la vuelta corta hasta que te queden puertas sin atender.
personal> ¿Cómo sabés que es martes?
!line> Clic, clic.
beto> Porque hoy hay medialunas.
```

- Each spoken line is one screen. The first speaker supplies the incoming portrait.
  Use `mum>`, `dad>`, `me>`, `beto>`, `line>` for stage directions or `miga>` from the reveal onward.
- Change the title after the closing bracket. Lines starting with # are private notes.
- For a choice, end the common dialogue with two blocks as above. The text after
  `work>` and `personal>` becomes the two buttons. Put one or more responses below
  each. A choice can go in any scene. Delete both blocks to make a linear call.
- Put `!` before a speaker for two soft clicks. Keep one `@sign` between spoken
  lines in [home]. Use `{sign}` in dialogue to insert the chosen business name.
- Keep the first line of [red] neutral to avoid a portrait spoiler.
  Calls can be missed. Gameplay instructions also appear below a live call and in
  history. They come from the current game state, independently of this script.
- Run `bun run test tests/story.test.ts` in the project root to check both files.
  A malformed script can prevent the game loading until corrected.

## All 22 calls

Plan and sample are minutes from the start. The sample uses seed 1 from
`pace/story-s1/pace.json`. These are milestones reached by a bot without dialogue.
Numbers are rounded and never start calls. A dash means no fixed target.
For the three post-reveal scenes the sample time assumes the reveal was already
acknowledged. The last walk and retirement are optional.

| # | Scene · ID | Plan | Sample | Unlock | What to write |
| --- | --- | ---: | ---: | --- | --- |
| 1 | La vacante · `home` | 0 | 0 | Start a fresh game | Choose walking over medicine. Turn over Dad’s plaque and name the business. |
| 2 | El teléfono del kiosco · `first` | — | 1st walk | Complete the first paid walk | Meet Beto. Return a dog to its door, spend the first earnings on shoes. |
| 3 | La chapa · `block` | 10 | 11.4 | Enter La cuadra | Dad hangs the plaque and starts advertising the business. |
| 4 | Un circuito cerrado · `staff` | 25 | 27.7 | Enter Empleados | Teach a closed route. Offer a practical question or an odd detail. |
| 5 | La Línea · `caballito` | — | 44.1 | Earn La Línea in Caballito | Explain standard routes and the optional one-minute trial. |
| 6 | La estampita · `palermo` | 45 | 45.7 | Enter Palermo | Mum reads a postcard. The first walk in a new place is yours. |
| 7 | Consultorio externo · `agency` | 75 | 70.1 | Enter Agencia | Teach the staffing sheet and keeping savings for the next stage. |
| 8 | Cinco barrios · `towers` | 120 | 118.9 | Enter Alta gama | Explain Serie A. Inaugurate five places and staff half the circuits in each. |
| 9 | El primer empleado · `robots` | 160 | 156.9 | Enter Robots | Explain who takes over and where the player is still needed. |
| 10 | Pedidos en el cielo · `air` | 220 | 219.0 | Enter Globos | Show the control room and how ground walks drive demand in the sky. |
| 11 | La grabación · `drones` | 255 | 254.6 | Enter Drones | Dad reviews the recording. Point to Brazil for more demand. |
| 12 | Llamada de larga distancia · `franchise` | 300 | 279.4 | Enter Franquicia | Prepare the Pavilion, Incubator and Colombia opening. |
| 13 | Volvé a casa · `clones` | 355 | 327.6 | Enter Clones | Mum sends the walker to Villa del Parque to open the lab. |
| 14 | Una copia de la voz · `lab` | — | 327.8 | Be in Villa del Parque from Clones onward | Open the lab and point to the Ramp and Tank. |
| 15 | Kourou · `space` | 410 | 374.4 | Enter Espacio | Dad directs the first launch from Kourou in the Guianas. |
| 16 | Equipaje de mano · `launch` | 412 | 375.1 | Buy the first rocket in the Guianas | Make the trip feel personal. The Moon’s infrastructure is needed to build on Mars. |
| 17 | El lado de abajo · `moon` | 416 | 379.1 | Buy Moon infrastructure | Mum spots home from space. Explain the optional bases and their discounts. |
| 18 | La otra punta de la correa · `red` | — | 378.4 | Reach Mars for the first time | Reveal Miga, the Martian dog operating Beto, and why he chose this walker. |
| 19 | Quince timbres · `domes` | 450 | 408.0 | Buy Mars infrastructure and acknowledge the reveal | Explain one dome per door and the choice of a resident breed. |
| 20 | El último paseo · `colony` | 475 | 455.3 | Buy the colony and acknowledge the reveal | After all 15 domes, offer the optional last walk with one of each discovered breed. |
| 21 | Una llave más · `homecoming` | — | Optional | Finish the last walk at a Martian door | Reunite Miga and Beto. Turn the family plaque into a key rack. |
| 22 | Turno mañana · `again` | — | Next run | Start a new generation after retiring | Mum takes the morning shift. Explain what survives retirement. |

## What the player will actually see

- Only a fresh opening auto-plays. Later calls wait for the player to answer.
  The notification hides during travel, menus, route recording and trials.
  Closing, skipping or backing out marks a call read. Replaying can explore
  the other reply. Neither answer changes progression.
- The highest eligible entry in story order wins. If already read, earlier
  unread entries stay in history. There is no backlog of ringing calls.
  Caballito to Palermo took about 1.6 minutes. Clones to lab took about 12
  seconds. Space to launch took about 41 seconds. Give each scene its own setup.
- Reaching Mars outranks every other call. Existing saves with evidence of Mars
  progress also qualify. In this run Mars came **before** Moon infrastructure.
  The Moon scene can land only in history. Avoid requiring it for the reveal.
- The last walk silences incoming calls. It needs Mars, a colony, an acknowledged
  reveal, no dogs in tow and no route recording or trial. Walk with every discovered
  breed and reach any Martian door. No other call is required for the finale.
- After retirement the sign and read calls carry over. The morning call has
  priority at the first stage until acknowledged, once across generations.
  It can happen before Mars. A read late scene can outrank earlier scenes in a new run.

See [the story notes](../docs/core/09-story.md) for foreshadowing and playtests.
