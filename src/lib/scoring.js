// Convert balls count to over string (e.g. 8 balls -> 1.2 overs)
export function ballsToOvers(balls) {
  const overs = Math.floor(balls / 6);
  const remaining = balls % 6;
  return parseFloat(`${overs}.${remaining}`);
}

// Calculate bowler's economy
export function calculateBowlerEconomy(runs, balls) {
  if (balls === 0) return 0.0;
  return parseFloat(((runs / balls) * 6).toFixed(2));
}

// Calculate batter's strike rate
export function calculateStrikeRate(runs, balls) {
  if (balls === 0) return 0.0;
  return parseFloat(((runs / balls) * 100).toFixed(2));
}

// Generate commentary text automatically based on delivery details
export function generateCommentary(
  over,
  ballInOver,
  bowlerName,
  strikerName,
  runsOffBat,
  extraType,
  extraRuns,
  isWicket,
  dismissalType,
  dismissedPlayerName,
  fielderName
) {
  const overBallStr = `${over}.${ballInOver}`;
  let actionStr = "";

  if (isWicket) {
    let dismissalDetail = "";
    if (dismissalType === "bowled") {
      dismissalDetail = `b. ${bowlerName}`;
    } else if (dismissalType === "caught") {
      dismissalDetail = fielderName ? `c. ${fielderName} b. ${bowlerName}` : `caught b. ${bowlerName}`;
    } else if (dismissalType === "lbw") {
      dismissalDetail = `lbw b. ${bowlerName}`;
    } else if (dismissalType === "stumped") {
      dismissalDetail = fielderName ? `st. ${fielderName} b. ${bowlerName}` : `stumped b. ${bowlerName}`;
    } else if (dismissalType === "runout") {
      dismissalDetail = fielderName ? `run out (${fielderName})` : `run out`;
    } else if (dismissalType === "caught_bowled") {
      dismissalDetail = `c & b. ${bowlerName}`;
    } else if (dismissalType === "hitwicket") {
      dismissalDetail = `hit wicket b. ${bowlerName}`;
    } else if (dismissalType === "retired_hurt") {
      dismissalDetail = `retired hurt`;
    }
    actionStr = `OUT! ${dismissedPlayerName} ${dismissalDetail}`;
  } else {
    const totalRuns = runsOffBat + extraRuns;
    if (extraType === "wide") {
      actionStr = `Wide, ${totalRuns} run${totalRuns > 1 ? "s" : ""}`;
    } else if (extraType === "noball") {
      actionStr = `No Ball! ${runsOffBat > 0 ? `${runsOffBat} run${runsOffBat > 1 ? "s" : ""} off bat` : ""}${extraRuns > 1 ? ` + ${extraRuns - 1} extra runs` : ""}`;
    } else if (extraType === "bye") {
      actionStr = `${extraRuns} Bye${extraRuns > 1 ? "s" : ""}`;
    } else if (extraType === "legbye") {
      actionStr = `${extraRuns} Leg Bye${extraRuns > 1 ? "s" : ""}`;
    } else {
      if (runsOffBat === 0) {
        actionStr = "no run";
      } else if (runsOffBat === 4) {
        actionStr = "FOUR! Elegant boundary";
      } else if (runsOffBat === 6) {
        actionStr = "SIX! Placed beautifully over the ropes";
      } else {
        actionStr = `${runsOffBat} run${runsOffBat > 1 ? "s" : ""}`;
      }
    }
  }

  return `${bowlerName} to ${strikerName}, ${actionStr}.`;
}

// Process a new delivery and update innings state
export function processDelivery(
  innings,
  delivery,
  battingPlayers,
  bowlingPlayers
) {
  // Clone innings state to avoid mutations
  const updated = JSON.parse(JSON.stringify(innings));

  const striker = battingPlayers.find((p) => p.id === delivery.strikerId);
  const nonStriker = battingPlayers.find((p) => p.id === delivery.nonStrikerId);
  const bowler = bowlingPlayers.find((p) => p.id === delivery.bowlerId);

  const strikerName = striker ? striker.name : "Striker";
  const nonStrikerName = nonStriker ? nonStriker.name : "Non-Striker";
  const bowlerName = bowler ? bowler.name : "Bowler";

  const isWide = delivery.extraType === "wide";
  const isNoBall = delivery.extraType === "noball";
  const isLegal = !isWide && !isNoBall;

  // Calculate ball in over
  const currentLegalBalls = updated.balls;
  const currentOver = Math.floor(currentLegalBalls / 6);
  const currentBallInOver = (currentLegalBalls % 6) + 1;

  // Over and ball numbers for this delivery doc
  const deliveryOver = currentOver;
  const deliveryBallInOver = isLegal ? currentBallInOver : (updated.balls % 6) + 1;

  // Increment total runs
  let runsAdded = delivery.runsOffBat;
  if (isWide || isNoBall) {
    runsAdded += delivery.extraRuns;
  } else if (delivery.extraType === "bye" || delivery.extraType === "legbye") {
    runsAdded += delivery.extraRuns;
  }
  updated.totalRuns += runsAdded;

  // Track extras
  if (delivery.extraType === "wide") {
    updated.extras.wides += delivery.extraRuns;
  } else if (delivery.extraType === "noball") {
    updated.extras.noBalls += delivery.extraRuns;
  } else if (delivery.extraType === "bye") {
    updated.extras.byes += delivery.extraRuns;
  } else if (delivery.extraType === "legbye") {
    updated.extras.legByes += delivery.extraRuns;
  }

  // Increment legal ball count
  if (isLegal) {
    updated.balls += 1;
    updated.overs = ballsToOvers(updated.balls);
  }

  // Ensure batting card exists for striker, nonStriker
  let strikerCard = updated.battingCard.find((c) => c.playerId === delivery.strikerId);
  if (!strikerCard && striker) {
    strikerCard = {
      playerId: striker.id,
      name: striker.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
      dismissal: "",
      strikeRate: 0,
    };
    updated.battingCard.push(strikerCard);
  }

  let nonStrikerCard = updated.battingCard.find((c) => c.playerId === delivery.nonStrikerId);
  if (!nonStrikerCard && nonStriker) {
    nonStrikerCard = {
      playerId: nonStriker.id,
      name: nonStriker.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
      dismissal: "",
      strikeRate: 0,
    };
    updated.battingCard.push(nonStrikerCard);
  }

  // Ensure bowler card exists
  let bowlerCard = updated.bowlingCard.find((c) => c.playerId === delivery.bowlerId);
  if (!bowlerCard && bowler) {
    bowlerCard = {
      playerId: bowler.id,
      name: bowler.name,
      overs: 0,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      economy: 0,
    };
    updated.bowlingCard.push(bowlerCard);
  }

  // Update striker batting card
  if (strikerCard) {
    strikerCard.runs += delivery.runsOffBat;
    if (delivery.extraType !== "wide") {
      strikerCard.balls += 1;
    }
    if (delivery.runsOffBat === 4) strikerCard.fours += 1;
    if (delivery.runsOffBat === 6) strikerCard.sixes += 1;
    strikerCard.strikeRate = calculateStrikeRate(strikerCard.runs, strikerCard.balls);
  }

  // Update bowler bowling card
  if (bowlerCard) {
    let bowlerRunsConceded = delivery.runsOffBat;
    if (isWide || isNoBall) {
      bowlerRunsConceded += delivery.extraRuns;
    }
    bowlerCard.runs += bowlerRunsConceded;

    if (isLegal) {
      bowlerCard.balls += 1;
      bowlerCard.overs = ballsToOvers(bowlerCard.balls);
    }
    bowlerCard.economy = calculateBowlerEconomy(bowlerCard.runs, bowlerCard.balls);
  }

  // Handle wicket
  let dismissedPlayerName = "";
  if (delivery.isWicket && delivery.dismissalType) {
    updated.totalWickets += 1;

    const dismissedId = delivery.dismissedPlayerId || delivery.strikerId;
    const dismissedCard = updated.battingCard.find((c) => c.playerId === dismissedId);
    
    if (dismissedCard) {
      dismissedCard.out = true;
      
      const dismissedPlayer = battingPlayers.find((p) => p.id === dismissedId);
      dismissedPlayerName = dismissedPlayer ? dismissedPlayer.name : "Batsman";

      let fielderName = "";
      if (delivery.fielderId) {
        const fielder = bowlingPlayers.find((p) => p.id === delivery.fielderId);
        fielderName = fielder ? fielder.name : "Fielder";
      }

      let desc = "";
      if (delivery.dismissalType === "bowled") desc = `b. ${bowlerName}`;
      else if (delivery.dismissalType === "caught") desc = fielderName ? `c. ${fielderName} b. ${bowlerName}` : `caught b. ${bowlerName}`;
      else if (delivery.dismissalType === "lbw") desc = `lbw b. ${bowlerName}`;
      else if (delivery.dismissalType === "stumped") desc = fielderName ? `st. ${fielderName} b. ${bowlerName}` : `stumped b. ${bowlerName}`;
      else if (delivery.dismissalType === "runout") desc = fielderName ? `run out (${fielderName})` : `run out`;
      else if (delivery.dismissalType === "caught_bowled") desc = `c & b. ${bowlerName}`;
      else if (delivery.dismissalType === "hitwicket") desc = `hit wicket b. ${bowlerName}`;
      else if (delivery.dismissalType === "retired_hurt") desc = `retired hurt`;

      dismissedCard.dismissal = desc;
    }

    if (bowlerCard && delivery.dismissalType !== "runout" && delivery.dismissalType !== "retired_hurt") {
      bowlerCard.wickets += 1;
    }

    if (dismissedId === updated.currentStrikerId) {
      updated.currentStrikerId = null;
    } else if (dismissedId === updated.currentNonStrikerId) {
      updated.currentNonStrikerId = null;
    }
  }

  // Strike rotation logic
  const runsThatRotate = delivery.runsOffBat + (delivery.extraType === "bye" || delivery.extraType === "legbye" ? delivery.extraRuns : 0);
  const shouldRotate = runsThatRotate % 2 !== 0;

  if (shouldRotate && updated.currentStrikerId !== null && updated.currentNonStrikerId !== null) {
    const temp = updated.currentStrikerId;
    updated.currentStrikerId = updated.currentNonStrikerId;
    updated.currentNonStrikerId = temp;
  }

  // Free hit
  if (isNoBall) {
    updated.isFreeHit = true;
  } else if (isLegal || isWide) {
    updated.isFreeHit = false;
  }

  // End of over logic
  const isOverCompleted = isLegal && currentBallInOver === 6;
  if (isOverCompleted) {
    if (updated.currentStrikerId !== null && updated.currentNonStrikerId !== null) {
      const temp = updated.currentStrikerId;
      updated.currentStrikerId = updated.currentNonStrikerId;
      updated.currentNonStrikerId = temp;
    }
    updated.lastBowlerId = updated.currentBowlerId;
    updated.currentBowlerId = null;
  }

  // Generate commentary text
  let fielderName = "";
  if (delivery.fielderId) {
    const fielder = bowlingPlayers.find((p) => p.id === delivery.fielderId);
    fielderName = fielder ? fielder.name : "";
  }
  const commentary = generateCommentary(
    deliveryOver,
    deliveryBallInOver,
    bowlerName,
    strikerName,
    delivery.runsOffBat,
    delivery.extraType,
    delivery.extraRuns,
    delivery.isWicket,
    delivery.dismissalType,
    dismissedPlayerName,
    fielderName
  );

  const processedDelivery = {
    ...delivery,
    over: deliveryOver,
    ballInOver: deliveryBallInOver,
    commentary: delivery.customRemark ? `${commentary} (${delivery.customRemark})` : commentary,
  };

  return { updatedInnings: updated, processedDelivery };
}
