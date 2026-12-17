# La otra punta de la correa

Writer’s notes. Contains the ending.

A mother needs a doctor in the family. A neighbour needs someone to take her
dog out while she works the hospital shift. The player chooses the second job.
By the end, Mamá asks for a key so she can cover the morning walk.

The player spends the campaign bringing dogs back to their humans. The last
customer has been trying to bring a human back to his dog.

## Directing Beto

Play him straight. A man at a kiosk sees the same neighbours walk by for years.
He knows their habits, gives the player useful advice and sometimes uses an odd
turn of phrase. His portrait stays human. Let the player pick up the pattern
without asking them to guess a species.

| Occasion | What a player might hear | What it means on a second play |
| --- | --- | --- |
| First return | The kiosk phone clicks twice. Beto says there can be news at the same tree on the way back. | Miga has just picked this walker for letting a dog stop there twice. |
| First employee | Turn after the roasted coffee, before the jasmine. In rain the turn moves half a block. | The turn follows a scent. A street name never entered his head. |
| Palermo postcard | Beto has drawn two moons over the Planetarium. | He drew the sky he knows. |
| Serie A | Dad’s almost here. Three short steps, one long, coins on the right. | Beto recognises someone before he comes into view. |
| Balloons | Everything important happens in the first forty centimetres. | The words come from someone at that height. |
| Drones | Beto asks for the sound on the video. The camera turns after two clicks. | A familiar control signal first heard in the kiosk call. |
| Franchise | “Who’s there with you?” “Beto.” A beat. “Sorry. I’ve got two lines going.” | The speaker has momentarily forgotten whose voice he’s using. |
| Villa lab | Say “I’m coming” again, like you already have the key in your hand. | Miga heard those words nine years ago. He has been waiting ever since. |
| Kourou and the Moon | The seat beside you buckles itself. Beto picks out one gate from space. | Someone has been trying to get home for a long time. |
| Mars | The paw comes off the button. Beto stops halfway through a smile. | The connection is finally visible. The dog is the caller. |

Keep the two clicks quiet, with the same timing each time. Players with audio off
get the same evidence through Dad’s recording and the later dialogue. Avoid
barks, canine puns from Beto, alien interference graphics and a mystery meter.
Even someone who guessed “dog” should still have a question about Beto.

## Where the player has a say

- Choose what Dad engraves on the back of the medical plaque. The sign appears
  in the family calls and eventually holds the neighbours’ keys.
- Four calls have a practical reply and a curious reply. They concern route
  length or the rain, signing the deal or recognising Dad, building the first
  piece or identifying the second voice, and the launch ramp or the key.
  Both replies remain available on replay. No answer pays cash or locks a goal.
- The opening call plays on a fresh start. Later calls wait for the player.
  Pause → Calls shows earlier scenes and a live next step. When several
  milestones pass, surface the latest one. Keep the arrival on Mars ahead of
  anything that would show Miga. A player who skips it can replay it.
- Each of the fifteen Martian doors can keep its resident breed or take one the
  player has discovered. Once the colony is bought, start the last walk in
  Calls. Each stretch of the walk adds another familiar breed. Any Martian door
  can open into the kiosk. Miga lets go. Beto takes a step on his own.
- The last walk is optional and untimed. The company keeps earning. The walk
  itself pays nothing. A new generation keeps the sign and archive, and Mamá
  takes the first shift.

## Blind playtest

Ask after the first hire, after the lab and after the ending, in that order.

1. How would you describe Beto to a friend? What would you do next in the game?
2. Who do you think is on the line? Which detail gave you that impression?
3. Why did the caller choose you? What do you remember from the first walk?

Record the first spontaneous suspicion separately from certainty. If players
settle on the answer in Buenos Aires, start by softening the height remark or
the directions. If the reveal feels arbitrary, check which calls players
actually answered before writing more clues. If a player understands Beto but
gets lost in the business, revise the live direction for that milestone.

Start with [the call map and writing guide](../../story/README.md). The game reads
[Spanish](../../story/es.txt) and [English](../../story/en.txt) directly.
The unlock and notification rules live in `src/ui/calls.ts`.
`src/ui/StoryPhone.ts` presents them. Save state and the ordered scene list are
in `src/sim/story.ts`. See `tests/story.test.ts` for progression checks.
