// Shared session library. Times are guides, and each step can be skipped.
export const practices = [
  {
    id:'desk-mobility', type:'workout', title:'Gentle mobility',
    description:'A comfortable, low-impact movement break for your desk day.',
    steps:[
      {title:'Settle in', seconds:30, cue:'Sit or stand comfortably. Let your arms rest and breathe normally.'},
      {title:'Shoulder rolls', seconds:45, cue:'Slowly roll your shoulders in a comfortable range. Keep the movement easy.'},
      {title:'Seated reach', seconds:45, cue:'Reach one arm gently upward, then switch sides. Stay within a comfortable range.'},
      {title:'Easy steps', seconds:60, cue:'Walk gently or march in place. Seated steps are an option.'}
    ]
  },
  {
    id:'standing-break', type:'workout', title:'Easy movement break',
    description:'An easy sequence with seated alternatives.',
    steps:[
      {title:'Easy steps', seconds:60, cue:'Walk at a comfortable pace or move your feet while seated.'},
      {title:'Side steps', seconds:45, cue:'Take small steps side to side, or tap each foot out while seated.'},
      {title:'Arm circles', seconds:45, cue:'Make small, relaxed circles with your arms. Switch direction if comfortable.'},
      {title:'Cool down', seconds:30, cue:'Slow down and let your breathing return to its usual pace.'}
    ]
  },
  {
    id:'seated-reset', type:'workout', title:'Seated desk reset',
    description:'A short movement sequence you can do in a chair.',
    steps:[
      {title:'Sit comfortably', seconds:30, cue:'Place your feet where they feel supported and relax your hands.'},
      {title:'Foot taps', seconds:45, cue:'Alternate gentle taps with each foot at your own pace.'},
      {title:'Shoulder release', seconds:45, cue:'Lift and lower your shoulders gently, then let them rest.'}
    ]
  },
  {
    id:'breath-awareness', type:'meditation', title:'Breath awareness',
    description:'Notice your natural breathing in a quiet, unhurried session.',
    steps:[
      {title:'Get comfortable', seconds:30, cue:'Choose a comfortable position. Keep your eyes open or gently closed.'},
      {title:'Notice your breath', seconds:120, cue:'Let your breathing stay natural. Notice each breath and return to it when your mind wanders.'},
      {title:'Return to the room', seconds:30, cue:'Notice the sounds around you and take your time returning to your day.'}
    ]
  },
  {
    id:'grounding', type:'meditation', title:'Sensory grounding',
    description:'A gentle attention practice using your surroundings.',
    steps:[
      {title:'Look around', seconds:60, cue:'Notice a few things you can see, without needing to name them aloud.'},
      {title:'Notice sounds', seconds:60, cue:'Listen for nearby or distant sounds. Let them come and go.'},
      {title:'Feel your support', seconds:60, cue:'Notice where your body meets the chair or floor. Adjust if you wish.'}
    ]
  },
  {
    id:'quiet-pause', type:'meditation', title:'One quiet pause',
    description:'A brief pause to rest your attention between tasks.',
    steps:[
      {title:'Pause', seconds:30, cue:'Settle into a comfortable position and let your shoulders relax.'},
      {title:'Rest your attention', seconds:60, cue:'Choose a sound or a natural breath to notice. There is no need to force it.'},
      {title:'Continue', seconds:30, cue:'Look around and return to your next activity when ready.'}
    ]
  }
];
export const practiceSeconds = p => p.steps.reduce((sum,s)=>sum+s.seconds,0);
