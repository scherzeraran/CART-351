/* PLEASE DO NOT CHANGE THIS FRAMEWORK ....
the get requests are all implemented and working ... 
so there is no need to alter ANY of the existing code: 
rather you just ADD your own ... */

window.onload = function () {
  document.querySelector("#queryChoice").selectedIndex = 0;
  //create once :)
  let description = document.querySelector("#Ex4_title");
  //array to hold the dataPoints
  let dataPoints = [];

  // /**** GeT THE DATA initially :: default view *******/
  // /*** no need to change this one  **/
  runQueryDefault("onload");

  /***** Get the data from drop down selection ****/
  let querySelectDropDown = document.querySelector("#queryChoice");

  querySelectDropDown.onchange = function () {
    console.log(this.value);
    let copyVal = this.value;
    console.log(copyVal);
    runQuery(copyVal);
  };

  /******************* RUN QUERY***************************  */
  async function runQuery(queryPath) {
    // // //build the url -end point
    const url = `/${queryPath}`;
    try {
      let res = await fetch(url);
      let resJSON = await res.json();
      console.log(resJSON);

      //reset the
      document.querySelector("#childOne").innerHTML = "";
      description.textContent = "";
      document.querySelector("#parent-wrapper").style.background =
        "rgba(51,102,255,.2)";

      switch (queryPath) {
        case "default": {
          displayAsDefault(resJSON);
          break;
        }
        case "one": {
          //sabine done
          displayInCirclularPattern(resJSON);
          break;
        }
        case "two": {
          //sabine done
          displayByGroups(resJSON, "weather", "eventName");
          break;
        }
        /***** TO DO FOR EXERCISE 4 *************************
         ** 1: Once you have implemented the mongodb query in server.py,
         ** you will receive it from the get request (THE FETCH HAS ALREADY BEEN IMPLEMENTED:: SEE ABOVE) 
         ** and will automatically will enter into the correct select case
         **  - based on the value that the user chose from the drop down list...)
         ** You need to design and call a custom display function FOR EACH query that you construct ...
         ** 4 queries - I want 4 UNIQUE display functions - you can use the ones I created
         ** as inspiration ONLY - DO NOT just copy and change colors ... experiment, explore, change ...
         ** you can create your own custom objects - but NO images, video or sound... (will get 0).
         ** bonus: if your visualizations(s) are interactive or animate.
         ****/
        case "three": {
          console.log("three");
          displayAsBloom(resJSON);
          break;
        }
        case "four": {
          console.log("four");
          displayAsEqualizer(resJSON);
          break;
        }

        case "five": {
          console.log("five");
          displayAsMirror(resJSON);
          break;
        }
        case "six": {
          console.log("six");
          displayAsStorm(resJSON);
          break;
        }
        default: {
          console.log("default case");
          break;
        }
      } //switch
    } catch (err) {
      console.log(err);
    }
  }
  //will make a get request for the data ...

  /******************* RUN DEFAULT QUERY***************************  */
  async function runQueryDefault(queryPath) {
    // // //build the url -end point
    const url = `/${queryPath}`;
    try {
      let res = await fetch(url);
      let resJSON = await res.json();
      console.log(resJSON);
      displayAsDefault(resJSON);
    } catch (err) {
      console.log(err);
    }
  }
  /*******************DISPLAY AS GROUP****************************/

  function displayByGroups(resultObj, propOne, propTwo) {
    dataPoints = [];
    let finalHeight = 0;
    //order by WEATHER and Have the event names as the color  ....

    //set background of parent ... for fun ..
    document.querySelector("#parent-wrapper").style.background =
      "rgba(51, 153, 102,1)";
    description.textContent = "BY WEATHER AND ALSO HAVE EVENT NAMES {COLOR}";
    description.style.color = "rgb(179, 230, 204)";

    let coloredEvents = {};
    let resultSet = resultObj.results;

    //reget
    let possibleEvents = resultObj.events;
    let possibleColors = [
      "rgb(198, 236, 217)",
      "rgb(179, 230, 204)",
      "rgb(159, 223, 190)",
      "rgb(140, 217, 177)",
      "rgb(121, 210, 164)",
      "rgb(102, 204, 151)",
      "rgb(83, 198, 138)",
      "rgb(64, 191, 125)",
      "rgb(255, 204, 179)",
      "rgb(255, 170, 128)",
      "rgb(255, 153, 102)",
      "rgb(255, 136, 77)",
      "rgb(255, 119, 51)",
      "rgb(255, 102, 26)",
      "rgb(255, 85, 0)",
      "rgb(230, 77, 0)",
      "rgb(204, 68, 0)",
    ];

    for (let i = 0; i < possibleColors.length; i++) {
      coloredEvents[possibleEvents[i]] = possibleColors[i];
    }

    let offsetX = 20;
    let offsetY = 150;
    // find the weather of the first one ...
    let currentGroup = resultSet[0][propOne];
    console.log(currentGroup);
    let xPos = offsetX;
    let yPos = offsetY;

    for (let i = 0; i < resultSet.length - 1; i++) {
      dataPoints.push(
        new myDataPoint(
          resultSet[i].dataId,
          resultSet[i].day,
          resultSet[i].weather,
          resultSet[i].start_mood,
          resultSet[i].after_mood,
          resultSet[i].after_mood_strength,
          resultSet[i].event_affect_strength,
          resultSet[i].event_name,
          //map to the EVENT ...
          coloredEvents[resultSet[i].event_name],
          //last parameter is where should this go...
          document.querySelector("#childOne"),
          //which css style///
          "point_two"
        )
      );

      /** check if we have changed group ***/
      if (resultSet[i][propOne] !== currentGroup) {
        //update
        currentGroup = resultSet[i][propOne];
        offsetX += 150;
        offsetY = 150;
        xPos = offsetX;
        yPos = offsetY;
      }
      // if not just keep on....
      else {
        if (i % 10 === 0 && i !== 0) {
          xPos = offsetX;
          yPos = yPos + 15;
        } else {
          xPos = xPos + 15;
        }
      } //end outer else

      dataPoints[i].update(xPos, yPos);
      finalHeight = yPos;
    } //for

    document.querySelector("#childOne").style.height = `${finalHeight + 20}px`;
  } //function

  /*****************DISPLAY IN CIRCUlAR PATTERN:: <ONE>******************************/
  function displayInCirclularPattern(resultOBj) {
    //reset
    dataPoints = [];
    let xPos = 0;
    let yPos = 0;
    //for circle drawing
    let angle = 0;
    let centerX = window.innerWidth / 2;
    let centerY = 350;

    let scalar = 300;
    let yHeight = Math.cos(angle) * scalar + centerY;

    let resultSet = resultOBj.results;
    let coloredMoods = {};

    let possibleMoods = resultOBj.moods;
    let possibleColors = [
      "rgba(0, 64, 255,.5)",
      "rgba(26, 83, 255,.5)",
      "rgba(51, 102, 255,.7)",
      "rgba(51, 102, 255,.4)",
      "rgba(77, 121,255,.6)",
      "rgba(102, 140, 255,.6)",
      "rgba(128, 159, 255,.4)",
      "rgba(153, 179, 255,.3)",
      "rgba(179, 198, 255,.6)",
      "rgba(204, 217, 255,.4)",
    ];

    for (let i = 0; i < possibleMoods.length; i++) {
      coloredMoods[possibleMoods[i]] = possibleColors[i];
    }

    //set background of parent ... for fun ..
    document.querySelector("#parent-wrapper").style.background =
      "rgba(0, 26, 102,1)";
    description.textContent = "BY AFTER MOOD";
    description.style.color = "rgba(0, 64, 255,.5)";

    for (let i = 0; i < resultSet.length - 1; i++) {
      dataPoints.push(
        new myDataPoint(
          resultSet[i].dataId,
          resultSet[i].day,
          resultSet[i].weather,
          resultSet[i].start_mood,
          resultSet[i].after_mood,
          resultSet[i].after_mood_strength,
          resultSet[i].event_affect_strength,
          resultSet[i].event_name,
          //map to the day ...
          coloredMoods[resultSet[i].after_mood],
          //last parameter is where should this go...
          document.querySelector("#childOne"),
          //which css style///
          "point_two"
        )
      );
      /*** circle drawing ***/
      xPos = Math.sin(angle) * scalar + centerX;
      yPos = Math.cos(angle) * scalar + centerY;
      angle += 0.13;

      if (angle > 2 * Math.PI) {
        angle = 0;
        scalar -= 20;
      }
      dataPoints[i].update(xPos, yPos);
    } //for

    document.querySelector("#childOne").style.height = `${yHeight}px`;
  } //function

  /*****************DISPLAY AS DEFAULT GRID :: AT ONLOAD ******************************/
  function displayAsDefault(resultOBj) {
    //reset
    dataPoints = [];
    let xPos = 0;
    let yPos = 0;
    const NUM_COLS = 50;
    const CELL_SIZE = 20;
    let coloredDays = {};
    let resultSet = resultOBj.results;
    possibleDays = resultOBj.days;
    /*
  1: get the array of days (the second entry in the resultOBj)
  2: for each possible day (7)  - create a key value pair -> day: color and put in the
  coloredDays object
  */
    console.log(possibleDays);
    let possibleColors = [
      "rgb(255, 102, 153)",
      "rgb(255, 77, 136)",
      "rgb(255, 51, 119)",
      "rgb(255, 26, 102)",
      "rgb(255, 0, 85)",
      "rgb(255, 0, 85)",
      "rgb(255, 0, 85)",
    ];

    for (let i = 0; i < possibleDays.length; i++) {
      coloredDays[possibleDays[i]] = possibleColors[i];
    }
/* for through each result
1: create a new MyDataPoint object and pass the properties from the db result entry to the object constructor
2: set the color using the coloredDays object associated with the resultSet[i].day
3:  put into the dataPoints array.
**/
    //set background of parent ... for fun ..
    document.querySelector("#parent-wrapper").style.background =
      "rgba(255,0,0,.4)";
    description.textContent = "DEfAULT CASE";
    description.style.color = "rgb(255, 0, 85)";

    //last  element is the helper array...
    for (let i = 0; i < resultSet.length - 1; i++) {
      dataPoints.push(
        new myDataPoint(
          resultSet[i].dataId,
          resultSet[i].day,
          resultSet[i].weather,
          resultSet[i].start_mood,
          resultSet[i].after_mood,
          resultSet[i].after_mood_strength,
          resultSet[i].event_affect_strength,
          resultSet[i].evnet_name,
          //map to the day ...
          coloredDays[resultSet[i].day],
          //last parameter is where should this go...
          document.querySelector("#childOne"),
          //which css style///
          "point"
        )
      );

      /** this code is rather brittle - but does the job for now .. draw a grid of data points ..
//*** drawing a grid ****/
      if (i % NUM_COLS === 0) {
        //reset x and inc y (go to next row)
        xPos = 0;
        yPos += CELL_SIZE;
      } else {
        //just move along in the column
        xPos += CELL_SIZE;
      }
      //update the position of the data point...
      dataPoints[i].update(xPos, yPos);
    } //for
    document.querySelector("#childOne").style.height = `${yPos + CELL_SIZE}px`;
  } //function

  /***********************************************/

  /*=====================================================================
  ** EXERCISE 3 :: MY VISUALIZATIONS (THREE -> SIX)
  ** everything below this line is new code.
  ** Shared helpers first, then one display function per query.
  ** Each display function:
  **   1: resets the dataPoints array
  **   2: builds a color map from the helper array sent by server.py
  **   3: creates one myDataPoint per db entry and positions it with update()
  **   4: adds interactivity (hover tooltips + one extra interaction each)
  **   5: animates (CSS transitions / keyframes - so nothing keeps running
  **      after the #childOne container is cleared by runQuery())
  =====================================================================*/

  /* how "good" each mood feels: used to measure if a mood went up or down */
  const MOOD_VALENCE = {
    happy: 2,
    serene: 2,
    well: 1,
    calm: 1,
    neutral: 0,
    moody: -1,
    anxious: -1,
    sad: -2,
    angry: -2,
    hurt: -2,
  };

  /********** HELPER :: usable width of the drawing area **********/
  function getDrawingWidth() {
    //#childOne has a 40px left margin + 15px padding so leave room for both
    return document.querySelector("#parent-wrapper").clientWidth - 110;
  }

  /********** HELPER :: create one data point from a db entry **********/
  function makeDataPoint(entry, color, parent, cssStyle) {
    let point = new myDataPoint(
      entry.dataId,
      entry.day,
      entry.weather,
      entry.start_mood,
      entry.after_mood,
      entry.after_mood_strength,
      entry.event_affect_strength,
      entry.event_name,
      color,
      parent,
      cssStyle
    );
    dataPoints.push(point);
    return point;
  }

  /********** HELPER :: one tooltip element per visualization **********/
  function createTooltip() {
    let tooltip = document.createElement("div");
    tooltip.classList.add("viz-tooltip");
    //lives inside #childOne so it is removed automatically on the next query
    document.querySelector("#childOne").appendChild(tooltip);
    return tooltip;
  }

  /********** HELPER :: show the entry details when hovering a point **********/
  function addTooltip(point, tooltip) {
    let childOne = document.querySelector("#childOne");
    point.container.addEventListener("mouseenter", function () {
      tooltip.innerHTML = `
        <strong>#${point.id}</strong> · ${point.day} · ${point.weather}<br>
        ${point.start_mood} &rarr; ${point.after_mood} (strength ${point.am_strength})<br>
        <em>${point.event_name}</em> (affect ${point.event_affect_strength})`;
      tooltip.style.opacity = 1;
    });
    point.container.addEventListener("mousemove", function (e) {
      //position relative to #childOne (works even while a point is animating)
      let rect = childOne.getBoundingClientRect();
      tooltip.style.left = `${e.clientX - rect.left + 14}px`;
      tooltip.style.top = `${e.clientY - rect.top + 14}px`;
    });
    point.container.addEventListener("mouseleave", function () {
      tooltip.style.opacity = 0;
    });
  }

  /********** HELPER :: simple absolutely positioned label **********/
  function makeLabel(text, x, y, cssStyle, parent) {
    let label = document.createElement("div");
    label.classList.add(cssStyle);
    label.innerHTML = text;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
    parent.appendChild(label);
    return label;
  }

  /*****************DISPLAY AS BLOOM :: <THREE> ******************************/
  /* positive after moods -> a flower.
  ** one petal per positive mood; distance from the center = after_mood_strength,
  ** dot size = event_affect_strength. The petals narrow towards their tips
  ** so the strongest moods form the points of the petals.
  ** INTERACTION: click a mood in the legend to isolate its petal; hover = details
  ** ANIMATION: points burst out of the center, then gently "breathe" */
  function displayAsBloom(resultObj) {
    dataPoints = [];
    let resultSet = resultObj.results;
    let possibleMoods = resultObj.moods;
    let childOne = document.querySelector("#childOne");
    childOne.onclick = null; //remove the click from query five if it was set

    document.querySelector("#parent-wrapper").style.background =
      "radial-gradient(circle at 50% 40%, rgb(255, 244, 214), rgb(255, 196, 120))";
    description.textContent = `THREE :: ${resultSet.length} ENTRIES THAT ENDED IN A POSITIVE MOOD`;
    description.style.color = "rgb(204, 85, 0)";

    //one warm color per positive mood
    let possibleColors = [
      "rgba(255, 94, 58, .75)",
      "rgba(255, 149, 0, .75)",
      "rgba(240, 190, 0, .8)",
      "rgba(232, 72, 120, .7)",
      "rgba(200, 120, 20, .75)",
    ];
    let coloredMoods = {};
    //map mood -> petal angle as well as mood -> color
    let petalAngles = {};
    let petalWidth = (2 * Math.PI) / possibleMoods.length;
    for (let i = 0; i < possibleMoods.length; i++) {
      coloredMoods[possibleMoods[i]] = possibleColors[i % possibleColors.length];
      //start at the top (-PI/2) and go around clockwise
      petalAngles[possibleMoods[i]] = i * petalWidth - Math.PI / 2;
    }

    let centerX = getDrawingWidth() / 2;
    let centerY = 360;
    const INNER_RADIUS = 45;
    let outerRadius = Math.min(310, centerX - 30);

    //faint guide rings for strength 3, 6 and 9
    for (let strength = 3; strength <= 9; strength += 3) {
      let r = INNER_RADIUS + ((strength - 1) / 8) * (outerRadius - INNER_RADIUS);
      let ring = document.createElement("div");
      ring.classList.add("bloom-ring");
      ring.style.width = `${r * 2}px`;
      ring.style.height = `${r * 2}px`;
      ring.style.left = `${centerX}px`;
      ring.style.top = `${centerY}px`;
      childOne.appendChild(ring);
      //label sits in the gap between the first two petals
      let gapAngle = -Math.PI / 2 + petalWidth / 2;
      makeLabel(`strength ${strength}`, centerX + Math.cos(gapAngle) * r, centerY + Math.sin(gapAngle) * r, "bloom-ring-label", childOne);
    }

    let tooltip = createTooltip();

    for (let i = 0; i < resultSet.length; i++) {
      let entry = resultSet[i];
      let point = makeDataPoint(
        entry,
        coloredMoods[entry.after_mood],
        childOne,
        "bloom-point"
      );
      //size by how strongly the event affected the participant
      let size = 5 + point.event_affect_strength * 1.2;
      point.container.style.width = `${size}px`;
      point.container.style.height = `${size}px`;
      //random breathing rhythm so the flower does not pulse in lockstep
      point.container.style.animationDelay = `${-Math.random() * 4}s`;

      //normalized strength 0 (weak) -> 1 (strong)
      let t = (point.am_strength - 1) / 8;
      let radius = INNER_RADIUS + t * (outerRadius - INNER_RADIUS) + (Math.random() - 0.5) * 14;
      //petal is wide in the middle and narrow at the tip
      let spread = (petalWidth / 2) * 0.85 * Math.sin(Math.PI * (0.15 + 0.82 * t));
      let angle = petalAngles[entry.after_mood] + (Math.random() * 2 - 1) * spread;

      let targetX = centerX + Math.cos(angle) * radius;
      let targetY = centerY + Math.sin(angle) * radius;

      //start in the middle ... then burst out (staggered)
      point.update(centerX, centerY);
      setTimeout(function () {
        point.container.classList.add("bloomed");
        point.update(targetX, targetY);
      }, 200 + i * 3);

      addTooltip(point, tooltip);
    }

    //center of the flower shows the count
    let heart = makeLabel(`${resultSet.length}<br><span>positive</span>`, centerX, centerY, "bloom-heart", childOne);

    //legend :: click a mood to isolate its petal
    let legend = document.createElement("div");
    legend.classList.add("viz-legend");
    childOne.appendChild(legend);
    let selectedMood = null;
    for (let i = 0; i < possibleMoods.length; i++) {
      let mood = possibleMoods[i];
      let chip = document.createElement("button");
      chip.classList.add("viz-chip");
      chip.innerHTML = `<span style="background:${coloredMoods[mood]}"></span>${mood}`;
      chip.addEventListener("click", function () {
        //click the same mood again to show everything
        selectedMood = selectedMood === mood ? null : mood;
        let count = 0;
        for (let p of dataPoints) {
          let keep = selectedMood === null || p.after_mood === selectedMood;
          p.container.classList.toggle("faded", !keep);
          if (keep) count++;
        }
        for (let c of legend.children) c.classList.remove("active");
        if (selectedMood !== null) chip.classList.add("active");
        heart.innerHTML = `${count}<br><span>${selectedMood === null ? "positive" : selectedMood}</span>`;
      });
      legend.appendChild(chip);
    }
    makeLabel("click a mood to isolate its petal · distance = after mood strength · size = event affect", 0, 34, "viz-hint", legend);

    childOne.style.height = `${centerY + outerRadius + 40}px`;
  } //function

  /*****************DISPLAY AS EQUALIZER :: <FOUR> ******************************/
  /* all entries sorted by event name -> one "audio track" per event.
  ** because the db already sorted by event_name, a new lane starts every time
  ** the event name changes (same idea as displayByGroups()).
  ** each entry is a bar: above the line = after_mood_strength,
  ** below the line = event_affect_strength.
  ** color = did the mood go UP (teal), stay the same (grey) or go DOWN (magenta)?
  ** INTERACTION: hover a lane to "play" it (others dim); hover a bar = details
  ** ANIMATION: bars grow out of the midline lane by lane */
  function displayAsEqualizer(resultObj) {
    dataPoints = [];
    let resultSet = resultObj.results;
    let childOne = document.querySelector("#childOne");
    childOne.onclick = null; //remove the click from query five if it was set

    document.querySelector("#parent-wrapper").style.background = "rgb(22, 20, 38)";
    description.textContent = "FOUR :: EVERY ENTRY, GROUPED BY EVENT — DID THE EVENT LIFT OR SINK THE MOOD?";
    description.style.color = "rgb(120, 230, 210)";

    const LANE_HEIGHT = 66;
    const LABEL_WIDTH = 250;
    const BAR_SCALE = 3; //px per strength unit
    const LEGEND_SPACE = 50;

    //pass 1: how many entries in the biggest group? (to fit the bars to the screen)
    let biggestGroup = 0;
    let runLength = 0;
    for (let i = 0; i < resultSet.length; i++) {
      if (i > 0 && resultSet[i].event_name !== resultSet[i - 1].event_name) runLength = 0;
      runLength++;
      biggestGroup = Math.max(biggestGroup, runLength);
    }
    let barStep = Math.min(8, (getDrawingWidth() - LABEL_WIDTH - 20) / biggestGroup);
    let barWidth = Math.max(2, barStep - 2);

    let wrap = document.createElement("div");
    wrap.classList.add("eq-wrap");
    wrap.style.top = `${LEGEND_SPACE}px`;
    childOne.appendChild(wrap);
    let tooltip = createTooltip();

    let lane = null;
    let laneIndex = -1;
    let indexInLane = 0;
    let laneShift = 0; //sum of mood changes, for the average
    let currentEvent = null;

    //writes the lane summary once a lane is finished
    function closeLane() {
      if (lane === null) return;
      let avg = laneShift / indexInLane;
      lane.querySelector(".eq-label").innerHTML = `${currentEvent}<br>
        <span>${indexInLane} entries · avg mood shift ${avg >= 0 ? "+" : ""}${avg.toFixed(2)}</span>`;
    }

    for (let i = 0; i < resultSet.length; i++) {
      let entry = resultSet[i];

      /** check if we have changed group (new event) ***/
      if (entry.event_name !== currentEvent) {
        closeLane();
        currentEvent = entry.event_name;
        laneIndex++;
        indexInLane = 0;
        laneShift = 0;
        lane = document.createElement("div");
        lane.classList.add("eq-lane");
        lane.style.top = `${laneIndex * LANE_HEIGHT}px`;
        lane.style.height = `${LANE_HEIGHT}px`;
        let label = document.createElement("div");
        label.classList.add("eq-label");
        label.style.width = `${LABEL_WIDTH - 20}px`;
        lane.appendChild(label);
        let midline = document.createElement("div");
        midline.classList.add("eq-midline");
        midline.style.left = `${LABEL_WIDTH}px`;
        midline.style.top = `${LANE_HEIGHT / 2}px`;
        lane.appendChild(midline);
        wrap.appendChild(lane);
      }

      //mood change: -4 (much worse) ... +4 (much better)
      let shift = MOOD_VALENCE[entry.after_mood] - MOOD_VALENCE[entry.start_mood];
      laneShift += shift;
      let color = "rgba(180, 180, 200, .55)";
      if (shift > 0) color = `rgba(80, 230, 200, ${0.45 + shift * 0.13})`;
      if (shift < 0) color = `rgba(255, 70, 160, ${0.45 - shift * 0.13})`;

      //the bar lives INSIDE the lane div, so its coordinates are relative to the lane
      let point = makeDataPoint(entry, color, lane, "eq-bar");
      let up = point.am_strength * BAR_SCALE;
      let down = point.event_affect_strength * BAR_SCALE;
      point.container.style.width = `${barWidth}px`;
      point.container.style.height = `${up + down}px`;
      //grow / pulse from the midline
      point.container.style.transformOrigin = `50% ${up}px`;
      point.container.style.transitionDelay = `${laneIndex * 90 + indexInLane * 6}ms`;
      point.container.style.setProperty("--pulse-delay", `${-Math.random()}s`);
      point.update(LABEL_WIDTH + indexInLane * barStep, LANE_HEIGHT / 2 - up);
      addTooltip(point, tooltip);

      indexInLane++;
    } //for
    closeLane();

    //trigger the grow transition on the next frame
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        for (let p of dataPoints) p.container.classList.add("grown");
      });
    });

    //legend
    let legend = document.createElement("div");
    legend.classList.add("viz-legend", "viz-legend-dark");
    legend.innerHTML = `
      <span class="viz-chip"><span style="background:rgb(80, 230, 200)"></span>mood went up</span>
      <span class="viz-chip"><span style="background:rgb(180, 180, 200)"></span>no change</span>
      <span class="viz-chip"><span style="background:rgb(255, 70, 160)"></span>mood went down</span>
      <span class="viz-hint-inline">above line = after mood strength · below = event affect · hover a lane to play it</span>`;
    childOne.appendChild(legend);

    childOne.style.height = `${LEGEND_SPACE + (laneIndex + 1) * LANE_HEIGHT + 10}px`;
  } //function

  /*****************DISPLAY AS MIRROR :: <FIVE> ******************************/
  /* Monday + Tuesday entries sorted by event_affect_strength ->
  ** a back-to-back (mirror) histogram: Monday grows to the left, Tuesday to the right.
  ** each row is one strength level (1 at the bottom ... 9 at the top).
  ** because the db sorted by strength, we start a new row each time the strength changes.
  ** INTERACTION: click a dot to highlight every entry with the same event; hover = details
  ** ANIMATION: dots slide out of the spine, filling from weakest to strongest */
  function displayAsMirror(resultObj) {
    dataPoints = [];
    let resultSet = resultObj.results;
    let possibleDays = resultObj.days; //["Monday","Tuesday"]
    let childOne = document.querySelector("#childOne");

    document.querySelector("#parent-wrapper").style.background =
      "linear-gradient(90deg, rgb(230, 226, 255), rgb(255, 255, 255) 50%, rgb(255, 236, 222))";
    description.textContent = "FIVE :: MONDAY VS TUESDAY — HOW STRONGLY DID THE EVENT AFFECT PEOPLE?";
    description.style.color = "rgb(90, 70, 160)";

    const ROW_HEIGHT = 34;
    const TOP = 70;
    const STEP = 13;
    const GAP = 34; //space between the spine and the first dot
    const MAX_STRENGTH = 9;
    let spineX = getDrawingWidth() / 2;

    //Monday -> left & violet, Tuesday -> right & orange
    let dayDirection = {};
    dayDirection[possibleDays[0]] = -1;
    dayDirection[possibleDays[1]] = 1;
    let dayColor = {};
    dayColor[possibleDays[0]] = "120, 90, 255";
    dayColor[possibleDays[1]] = "255, 130, 40";

    //headers + spine
    makeLabel(possibleDays[0].toUpperCase(), spineX - 200, 20, "mirror-header", childOne).style.color = `rgb(${dayColor[possibleDays[0]]})`;
    makeLabel(possibleDays[1].toUpperCase(), spineX + 80, 20, "mirror-header", childOne).style.color = `rgb(${dayColor[possibleDays[1]]})`;
    let spine = document.createElement("div");
    spine.classList.add("mirror-spine");
    spine.style.left = `${spineX}px`;
    spine.style.top = `${TOP - 10}px`;
    spine.style.height = `${MAX_STRENGTH * ROW_HEIGHT}px`;
    childOne.appendChild(spine);

    let tooltip = createTooltip();
    let info = makeLabel("click a dot to follow its event", 0, 0, "mirror-info", childOne);

    let currentStrength = null;
    let counts = {};

    //writes "n" at the outer end of both halves of a row
    function labelRow(strength, rowY) {
      for (let day of possibleDays) {
        let n = counts[day] || 0;
        let x = spineX + dayDirection[day] * (GAP + n * STEP + 14);
        let l = makeLabel(n, x, rowY, "mirror-count", childOne);
        l.style.color = `rgb(${dayColor[day]})`;
      }
    }

    for (let i = 0; i < resultSet.length; i++) {
      let entry = resultSet[i];
      let strength = entry.event_affect_strength;
      let rowY = TOP + (MAX_STRENGTH - strength) * ROW_HEIGHT;

      /** new strength -> new row ***/
      if (strength !== currentStrength) {
        if (currentStrength !== null) {
          labelRow(currentStrength, TOP + (MAX_STRENGTH - currentStrength) * ROW_HEIGHT);
        }
        currentStrength = strength;
        counts = {};
        makeLabel(strength, spineX, rowY, "mirror-level", childOne);
      }
      let slot = counts[entry.day] || 0;
      counts[entry.day] = slot + 1;

      //stronger affect = more opaque
      let color = `rgba(${dayColor[entry.day]}, ${0.3 + strength * 0.075})`;
      let point = makeDataPoint(entry, color, childOne, "mirror-point");
      let targetX = spineX + dayDirection[entry.day] * (GAP + slot * STEP);

      //start on the spine ... slide out
      point.update(spineX, rowY);
      setTimeout(function () {
        point.container.classList.add("slid");
        point.update(targetX, rowY);
      }, 150 + i * 5);

      addTooltip(point, tooltip);

      //click :: highlight all entries with the same event
      point.container.addEventListener("click", function (e) {
        e.stopPropagation();
        let selected = point.container.classList.contains("chosen") ? null : point.event_name;
        let perDay = {};
        for (let p of dataPoints) {
          let match = selected !== null && p.event_name === selected;
          p.container.classList.toggle("chosen", match);
          p.container.classList.toggle("faded", selected !== null && !match);
          if (match) perDay[p.day] = (perDay[p.day] || 0) + 1;
        }
        info.innerHTML = selected === null
          ? "click a dot to follow its event"
          : `<strong>${selected}</strong> · ${possibleDays[0]}: ${perDay[possibleDays[0]] || 0} · ${possibleDays[1]}: ${perDay[possibleDays[1]] || 0}`;
      });
    } //for
    if (currentStrength !== null) {
      labelRow(currentStrength, TOP + (MAX_STRENGTH - currentStrength) * ROW_HEIGHT);
    }

    makeLabel("event affect strength", spineX, TOP + MAX_STRENGTH * ROW_HEIGHT, "mirror-axis", childOne);

    //click the background to clear the highlight
    childOne.onclick = function () {
      for (let p of dataPoints) p.container.classList.remove("chosen", "faded");
      info.innerHTML = "click a dot to follow its event";
    };

    childOne.style.height = `${TOP + MAX_STRENGTH * ROW_HEIGHT + 40}px`;
  } //function

  /*****************DISPLAY AS STORM :: <SIX> ******************************/
  /* entries that started AND ended negative, sorted by weather ->
  ** one cloud per weather condition, raining its entries.
  ** a new cloud starts every time the weather changes (db sorted by weather).
  ** drop length = after_mood_strength, fall speed = event_affect_strength.
  ** the drop SHAPE follows the weather (snow flakes drift, sun rays are short + gold,
  ** stormy clouds flash).
  ** INTERACTION: hover a column to freeze the rain + read drops;
  **   the button lets the rain "settle" into puddles = a bar chart of the counts
  ** ANIMATION: continuous CSS falling / drifting */
  function displayAsStorm(resultObj) {
    dataPoints = [];
    let resultSet = resultObj.results;
    let possibleWeather = resultObj.weather;
    let childOne = document.querySelector("#childOne");
    childOne.onclick = null; //remove the click from query five if it was set

    document.querySelector("#parent-wrapper").style.background =
      "linear-gradient(rgb(52, 60, 82), rgb(96, 108, 130))";
    description.textContent = "SIX :: NEGATIVE BEFORE AND AFTER — RAINING BY WEATHER";
    description.style.color = "rgb(210, 220, 240)";

    //one tone per weather (index matches the weather helper array)
    let possibleColors = [
      "rgba(150, 120, 255, .85)", //stormy
      "rgba(110, 170, 255, .8)", //raining
      "rgba(255, 210, 80, .9)", //sunny
      "rgba(190, 200, 215, .8)", //cloudy
      "rgba(150, 230, 255, .8)", //clear
      "rgba(255, 255, 255, .9)", //snowing
      "rgba(160, 165, 175, .8)", //grey
      "rgba(200, 210, 210, .6)", //fog
    ];
    let coloredWeather = {};
    for (let i = 0; i < possibleWeather.length; i++) {
      coloredWeather[possibleWeather[i]] = possibleColors[i % possibleColors.length];
    }

    //pass 1: how many weather groups are there? (to size the columns)
    let numGroups = 0;
    for (let i = 0; i < resultSet.length; i++) {
      if (i === 0 || resultSet[i].weather !== resultSet[i - 1].weather) numGroups++;
    }
    let columnWidth = getDrawingWidth() / Math.max(1, numGroups);

    const CLOUD_Y = 130;
    const RAIN_TOP = 175;
    const RAIN_HEIGHT = 360;
    const PUDDLE_STEP = 9;
    let puddleBottom = RAIN_TOP + RAIN_HEIGHT;
    //max 10 per row so the puddles grow tall enough to compare like a bar chart
    let perRow = Math.max(1, Math.min(10, Math.floor((columnWidth - 30) / PUDDLE_STEP)));

    let tooltip = createTooltip();
    let column = null;
    let columnIndex = -1;
    let indexInColumn = 0;
    let currentWeather = null;
    let columnLabel = null;
    //stores rain + puddle positions for every drop
    let drops = [];

    for (let i = 0; i < resultSet.length; i++) {
      let entry = resultSet[i];

      /** new weather -> new cloud + column ***/
      if (entry.weather !== currentWeather) {
        if (columnLabel !== null) columnLabel.innerHTML = `${currentWeather}<br><span>${indexInColumn}</span>`;
        currentWeather = entry.weather;
        columnIndex++;
        indexInColumn = 0;

        //the column catches the hover (freeze the rain)
        column = document.createElement("div");
        column.classList.add("storm-column");
        column.style.left = `${columnIndex * columnWidth}px`;
        column.style.width = `${columnWidth}px`;
        column.style.height = `${puddleBottom + 10}px`;
        childOne.appendChild(column);

        //cloud built out of overlapping puffs
        let cloud = document.createElement("div");
        cloud.classList.add("storm-cloud");
        if (currentWeather === "stormy") cloud.classList.add("storm-flash");
        if (currentWeather === "sunny") cloud.classList.add("storm-sun");
        cloud.style.left = `${columnWidth / 2}px`;
        cloud.style.top = `${CLOUD_Y}px`;
        let puffs = [[-28, 6, 34], [0, -8, 46], [28, 6, 36], [8, 10, 30]];
        for (let puff of puffs) {
          let p = document.createElement("div");
          p.classList.add("storm-puff");
          p.style.left = `${puff[0]}px`;
          p.style.top = `${puff[1]}px`;
          p.style.width = `${puff[2]}px`;
          p.style.height = `${puff[2]}px`;
          cloud.appendChild(p);
        }
        column.appendChild(cloud);
        columnLabel = makeLabel("", columnWidth / 2, CLOUD_Y - 85, "storm-label", column);
      }

      let point = makeDataPoint(entry, coloredWeather[entry.weather], column, "storm-drop");
      //shape by weather
      if (entry.weather === "snowing") point.container.classList.add("drop-snow");
      else if (entry.weather === "sunny") point.container.classList.add("drop-sun");
      else point.container.style.height = `${6 + point.am_strength * 2}px`;

      //stronger event affect = faster fall
      let duration = 4.2 - point.event_affect_strength * 0.3;
      if (entry.weather === "snowing") duration *= 1.8;
      point.container.style.animationDuration = `${duration}s`;
      point.container.style.animationDelay = `${-Math.random() * duration}s`;
      point.container.style.setProperty("--fall", `${RAIN_HEIGHT - 20}px`);

      let rainX = 18 + Math.random() * (columnWidth - 36);
      let rainY = RAIN_TOP - 20 + Math.random() * 20;
      //puddle: stack from the bottom up, like a bar
      let puddleX = 15 + (indexInColumn % perRow) * PUDDLE_STEP;
      let puddleY = puddleBottom - 8 - Math.floor(indexInColumn / perRow) * PUDDLE_STEP;
      drops.push({ point: point, rainX: rainX, rainY: rainY, puddleX: puddleX, puddleY: puddleY });
      point.update(rainX, rainY);
      addTooltip(point, tooltip);

      indexInColumn++;
    } //for
    if (columnLabel !== null) columnLabel.innerHTML = `${currentWeather}<br><span>${indexInColumn}</span>`;

    //ground line
    let ground = document.createElement("div");
    ground.classList.add("storm-ground");
    ground.style.top = `${puddleBottom}px`;
    ground.style.width = `${getDrawingWidth()}px`;
    childOne.appendChild(ground);

    //button :: let the rain settle into puddles (a bar chart of counts per weather)
    let settled = false;
    let button = document.createElement("button");
    button.classList.add("viz-chip", "storm-button");
    button.textContent = "let the rain settle";
    button.addEventListener("click", function () {
      settled = !settled;
      button.textContent = settled ? "make it rain again" : "let the rain settle";
      for (let d of drops) {
        d.point.container.classList.toggle("settled", settled);
        if (settled) d.point.update(d.puddleX, d.puddleY);
        else d.point.update(d.rainX, d.rainY);
      }
    });
    childOne.appendChild(button);
    makeLabel("drop length = after mood strength · speed = event affect · hover a cloud's column to freeze it", 190, 8, "viz-hint", childOne).style.color = "rgb(210, 220, 240)";

    childOne.style.height = `${puddleBottom + 30}px`;
  } //function

  /***********************************************/
};
