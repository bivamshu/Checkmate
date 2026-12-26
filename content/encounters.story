# Side scenes. Each stands alone; encounters.json says where and when it can happen.

== whose_go @ chess-club
Two of the old men had stopped playing. They were leaning over a board with hardly anything on it, and they weren't speaking.
"It's drawn," said one.
"It's *won*," said the other.
"Ask the boy."
They both looked at Sam.
? whose fen="8/8/8/4k3/8/4K3/4P3/8 w - - 0 1"
- [go] "Whose go is it?" said Sam.
  There was a silence. "Well, it's his," said the first old man. "It's *yours*," said the second. They looked at one another. If it was White's go it was a draw. If it was Black's then he'd have to get out of the way, and it was lost.
- [drawn] "I think it's drawn," said Sam.
  "HA," said the first old man. "If it's your go," said Sam. "If it's his, it isn't." The first old man stopped in the middle of the *ha*.
- [won] "I think it's won," said Sam.
  "HA," said the second old man. "If it's his go," said Sam. "If it's yours, it isn't." The second old man stopped in the middle of the *ha*.
It turned out that nobody knew. They'd been arguing for so long that they'd forgotten who'd moved last. They set it up again from the beginning. They were still at it when Mr. Okoro turned off the lights.

== pigs @ chess-club
Moira was over from the other club, to borrow a clock. She sat down to wait for it, and got her knitting out. It was a very strange shape.
"Is it a scarf?" said Sam.
"It's for a pig."
? pig
- [cold] "Does it get cold?"
  "She doesn't," said Moira. "She likes to be asked."
- [name] "What's she called?"
  "Resignation," said Moira. "She was the runt. Everybody said to give up on her." She turned the row. "She's twenty-two stone."
- [quiet] He held the wool for her.
  It was a big ball, and it wanted to get away. After a time she said, "You're good at that. You don't pull." She said it in the voice of somebody who'd tried a lot of people.
She did eleven rows. When the clock came she held the thing up against Sam, and looked at it with her head on one side, and wrote something down.

== rematch @ alterations-shop
It was ten to five. There weren't any customers. Mary put five buttons on the felt in a row.
"One game," she said. "Five minutes each. If you win you get a button. If I win I get to do up your zip, because I can't look at it."
"It's done up."
"It's *wonky*."
! match vs=mary level=hard flag=blitz clock=300
  note: There's always one piece that's unhappy. See if it would like to be somewhere else.
{blitz=win}
She gave him the button. It was a navy one. He put it in his top pocket, where it wouldn't fall out, and Mary watched him do it, and then went and looked for something at the back of the shop for rather a long time.
{blitz=draw}
"Half a button," said Mary. She actually got the scissors out. In the end they left it on the corner of the felt, where neither of them had to have it.
{blitz=loss}
She did up his zip. She took it all the way down and started again from the bottom, frowning. It went up like a train. "There," she said. She patted it. Then she looked at her own hand as if it had done that without her.
{}

== best_ever @ mikes-house
"I'm going to show you," said Mike, "the best move that I've ever done."
He'd got it on the back of a cereal box. He'd been saving it. He set it all up, and he stood behind Sam's chair, breathing.
"I was nine. It was my nan. Go on. What did I do?"
! board w=mike b=nan fen="6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"
  < Rd8# It was at the back. She'd never let her king have a window.
    hint: Nan's king has got three pawns in front of him, and no way out. Is there anything on the back row?
  "MATE!" said Mike. "I was *nine*! She said a word!"
? nan
- [good] "That's really good," said Sam. | mike+5
  "I *know*," said Mike. He looked at it. He'd gone a bit quiet. "She used to let me have the window seat," he said. "In the car. She said she didn't like it. I bet she did."
- [word] "What word?" | mike+5
  Mike told him. "Your *nan* did?" "She'd been in the navy," said Mike.
- [window] "She should've moved a pawn," said Sam. | mike+5
  "She did, the next time," said Mike. "She did it every single game after that. First move. *There's my window*, she'd say." He put the cereal box back in his drawer, underneath his good socks.

== umbrella @ mikes-house
There was a car in the drive that Sam didn't know, and he stood by the postbox for a minute. Then he went in anyway. You could do that.
There was a small old woman at the table, in the fourth chair, with a cup of tea. There was an umbrella on the table in front of her. It was enormous.
"This is Ilse," said Gared. "I've played her eleven times."
"I lost ten," said Ilse. "He left this under the table in 1996. I've been meaning to post it." She looked at Sam. She had two pairs of glasses on her head. "Is this him?"
"This is Sam," said Gared.
"Does he play?"
"You could ask him," said Gared.
! match vs=ilse level=hard flag=ilse
  note: She'd sooner win slowly. If you hurry, she's delighted.
{ilse=win}
Ilse looked at the board through one pair of glasses, and then through the other. "He doesn't let go of things," she said, to Gared. "You always let go." "I know," said Gared. "I'm trying to learn it from him."
{ilse=draw|loss}
"You nearly had me, there," said Ilse. She put a finger down on the exact square. "And there. You stopped, and thought, *oh, that can't be for me*." She patted the back of his hand. "It was. It usually is."
{}
She forgot her other glasses. Gared found them after she'd gone, in the bread bin. He stood there holding them. "I'll have to take them back," he said. He sounded as if he'd been given something.
? umbrella
- [eleven] "What happened in the eleventh?" said Sam. | gared+5
  "Oh, I let her have it," said Gared. "No. I didn't. I've always *said* that." He put the glasses in his top pocket. "She was just better than me, that day."
- [rain] "It's going to rain," said Sam. | gared+5
  They both looked at the umbrella. "I never liked it," said Gared. "I left it there on purpose."

== brick_hat @ library-green
There was a man in a hat, on the bench. He had a board next to him, and a jam jar with some coins in. A bit of cardboard said BEAT ME AND TAKE THE JAR.
There was about two pounds in it. There was also a button, and a foreign one with a hole.
"I'm quick," said the man in the hat. "I warn people."
! match vs=hat level=medium flag=hat clock=180
  note: Get your king indoors. Quick players like a draught.
{hat=win}
The man in the hat tipped it. He held out the jar. He'd got very worn-out cuffs.
? jar
- [leave] "I'm all right," said Sam. "Can I play you again?"
  "They never ask that," said the man in the hat. He put the jar down between them, and took his hat off, and set up the pieces with both hands. He wasn't quick at all, this time. He was really very good.
- [button] Sam took the button.
  "That's the lucky one," said the man in the hat. "Go on, then. I've only got it on loan."
{hat=draw|loss}
"Bad luck," said the man in the hat. He shook the jar. "It's not the money," he said. "It's so they'll sit down."
{}

== atlases @ college
Jason was at the table by the atlases. He'd got a sheet of paper, and he was looking at it as though it had been rude to him.
"May I ask you something?" he said. "I've had this for a week. It's from a game I won. I don't believe I should have."
He turned the board round. He'd been White, and he'd been in check.
! board fen="6k1/5ppp/8/8/1b6/8/3Q1PPP/4r1K1 w - - 0 1"
  "I took the rook," said Jason. "It was check. There was only one way to do it."
  < Qxe1 He nodded. "And then she resigned. She was very upset."
    hint: White's in check from the rook. The queen can take it.
  > Bxe1 "But she could have taken back," said Jason. "I'd *forgotten* about her bishop. I'd have had a king and three pawns. She'd have had all that, and a bishop."
  "So you didn't win," said Sam.
  "No," said Jason. He looked relieved. "I thought so. I only won because she believed me."
? believed
- [tell] "You could tell her," said Sam. | jason+10
  "I've written a letter," said Jason. He had. It was three pages long. It had a diagram. "I wanted to be sure that it was true first."
- [same] "People do believe you," said Sam. | jason+10
  Jason thought about it for so long that a bell went. "I believe *me*," he said. "That's the trouble. I ought to look more."
- [done] "I've done that," said Sam. "Given up when I didn't have to."
  "Which move?" said Jason, and got his pencil out; and then he looked at Sam's face, and put it away again. He pushed the tub across. It was grapes.

== odd_sock @ sams-room
There was a knock. Sam looked at the door for a bit. He'd forgotten that people could do that.
It was the woman from downstairs, who did the service washes. She was holding something in a tissue.
"Is this one of yours?" she said. "It came out with the football kit."
It was a pawn. It was a white one. It was extremely clean.
? pawn
- [no] "It isn't mine," said Sam. "I've got all of mine."
  "Well, it's somebody's," she said. "It must've been through at sixty." She thought about it. "You'd better have it. You'll know what to say to it." He stood it on the windowsill, next to the red book. It looked like somebody waiting for a bus.
- [team] "It might be the football team's."
  They both considered the football team. "No," she said. She put it down on his table, very politely, on its feet. "It'll be for if you lose one," she said.
Nobody ever came for it. He never did lose one. But it was good to know that it was there.

== autograph @ library-green
"Excuse be," said somebody.
It was the boy with the cold. He'd got taller. He'd got a pen.
"By brother doesd't believe I beat you," he said. "Or I drew with you, or subthing. I cad't rebember. Would you write it dowd?"
? wrote
- [write] Sam wrote it down. *We played. It was a good game. Sam.*
  The boy read it. He went pink right up to the hair. "It *was*, wasn't it?" he said. It was the first time that Sam had ever heard him say an N.
- [show] "I've got it here," said Sam.
  He had. It was in the red book, about a third of the way through. They read it together, on the bench, till it got too dark to. They'd both of them been terrible. It was wonderful.

== washing_up @ mikes-house
"And it's the frying pan," said Mike, into the end of a whisk. He'd got to do a two-hour show on Tuesday, and he was practising on the washing-up. "He's been out there since breakfast. There's *egg*. It's a really big ask for the sponge, this late on."
"Can I say something?" said Gared.
"We're live, Dad."
? whisk
- [pan] "He's going for the handle," said Sam, into a wooden spoon. | mike+10
  "He's going for the HANDLE!" said Mike. "I've never *seen* that! That's a young man with no fear of the handle!" It took them forty minutes to do nine things. It was the best forty minutes of the week.
- [quiet] "Do it without the voice," said Sam. | mike+10
  Mike lowered the whisk. "What, just... talk?" He looked at the pan. "It was my nan's," he said, after a bit. "It's older than Dad. She made us eggs in it, when he was away." There wasn't any sound, only the tap. "Oh," said Mike. "That's quite good, isn't it?"
- [gared] "Let him," said Sam. | mike+5 gared+5
  Mike held out the whisk. Gared bent down to it, with his hands behind his back. "That's my cup," he told the listeners. He went out and had a look at his gutters.
