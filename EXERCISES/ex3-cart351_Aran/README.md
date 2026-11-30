# CART 351 – Exercise 3: Patterns and MongoDB

## Aran Scherzer

### Three: entries where the after mood is positive
```python
mongo.db.dataStuff.find({"after_mood": {"$in": positive_moods}})
```
I used `$in` to match any entry whose `after_mood` is one of the moods in the `positive_moods` list from the top of `server.py`. I also send that list back to the client so I can use it for the colours.

### Four: all entries sorted by event name
```python
mongo.db.dataStuff.find().sort("event_name", 1)
```
An empty `find()` gets every entry, and `.sort("event_name", 1)` sorts them alphabetically by event. This puts all the entries for the same event next to each other.

### Five: Monday or Tuesday, sorted by event affect strength
```python
mongo.db.dataStuff.find({"day": {"$in": ["Monday", "Tuesday"]}}).sort("event_affect_strength", 1)
```
I used `$in` to keep only entries that happened on a Monday or a Tuesday, then sorted them from the weakest to the strongest `event_affect_strength`.

### Six: start mood and after mood both negative, sorted by weather
```python
mongo.db.dataStuff.find({
    "start_mood": {"$in": negative_moods},
    "after_mood": {"$in": negative_moods}
}).sort("weather", 1)
```
When I put two conditions in the same filter, MongoDB treats them as AND, so an entry only matches if both its start mood and its after mood are in the `negative_moods` list. I then sorted the results by weather so each weather type is grouped together.

## The visualizations

### Three: Bloom
![Query three](screenshots/query_three.png)

Since these are all entries that ended in a good mood, I wanted the shape to feel like a flower opening up. Each positive mood is a petal. The further a dot is from the centre, the stronger the after mood, and the bigger the dot the stronger the event's afect. When the view loads, the dots move out from the centre, then slowly pulse. When clicked, a mood in the legend will show only that petal.

### Four: Equalizer
![Query four](screenshots/query_four.png)

Sorting by event made me think of a list of audio traks, so I drew each event as a lane in a sound mixer. Each entry is a bar: the part above the line is the after mood strngth and the part below is the event affect strength. I wanted to show whether an event lifts people up or brings them down, so the bar is teal if the mood went up, grey if it stayed the same and pink if it went down. Hovering a lane makes its bars bounce like an equalizer.

### Five: Mirror
![Query five](screenshots/query_five.png)

Because this query compares two days, it's a mirrored chart with Monday on the left and Tuesday on the right. Each row is one strength level from 1 to 9, and each dot is one  entry, so you can compare the two days at every level. The dots slide out from the middle, filing from the weakest row up. Clicking a dot highlights every entry for that same event on both days.

### Six: Storm
![Query six](screenshots/query_six.png)

These people were in a bad mood before and after the event, so I turned each weather type into a cloud raining its entries. Longer drops mean a stronger after mood and faster drops mean a stronger event affect. The drops change with the weather like snow drifts, sunny drops are small and gold, and the stormy cloud flashes. Clicking  "let the rain settle" stacks the drops under each cloud so people can compare how many entries each weather has.
