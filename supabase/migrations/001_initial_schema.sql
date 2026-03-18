-- ============================================================
-- Sport Fusion Bingo — Initial Schema
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  email text not null,
  chips integer not null default 5,
  premium_coins integer not null default 0,
  last_daily_bonus timestamptz,
  login_streak integer not null default 0,
  total_games integer not null default 0,
  total_wins integer not null default 0,
  tournament_wins integer not null default 0,
  avatar_color text default '#FFD700',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- SPORTS
-- ============================================================
create table public.sports (
  id text primary key,
  name text not null,
  icon text not null,
  available_from date not null,
  call_items jsonb not null default '[]',
  is_licensed boolean not null default false,
  created_at timestamptz default now()
);

-- ============================================================
-- GAME ROOMS
-- ============================================================
create table public.game_rooms (
  id uuid primary key default uuid_generate_v4(),
  sport_id text not null references public.sports(id),
  status text not null default 'waiting' check (status in ('waiting','active','finished')),
  game_type text not null default 'standard' check (game_type in ('standard','tournament','surprise')),
  chip_cost integer not null default 2,
  max_players integer not null default 50,
  min_players integer not null default 3,
  started_at timestamptz,
  finished_at timestamptz,
  window_start timestamptz not null default now(),
  window_end timestamptz,
  called_items jsonb not null default '[]',
  current_item text,
  winner_id uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- ============================================================
-- GAME PLAYERS
-- ============================================================
create table public.game_players (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  is_bot boolean not null default false,
  bot_name text,
  card jsonb not null,
  marked_positions boolean[][] not null default array_fill(false, array[5,5]),
  has_bingo boolean not null default false,
  bingo_pattern text,
  finish_position integer,
  chips_earned integer default 0,
  joined_at timestamptz default now()
);

-- ============================================================
-- TOURNAMENTS
-- ============================================================
create table public.tournaments (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  sport_id text not null references public.sports(id),
  entry_cost integer not null default 5,
  surprise_cost integer default 8,
  prize_pool integer not null default 0,
  starts_at timestamptz not null,
  status text not null default 'upcoming' check (status in ('upcoming','active','finished')),
  rounds integer not null default 3,
  max_players integer not null default 200,
  current_players integer not null default 0,
  is_surprise boolean not null default false,
  surprise_events jsonb default '[]',
  winner_id uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- ============================================================
-- TOURNAMENT PLAYERS
-- ============================================================
create table public.tournament_players (
  id uuid primary key default uuid_generate_v4(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  entered_surprise boolean not null default false,
  current_round integer not null default 1,
  is_eliminated boolean not null default false,
  finish_position integer,
  chips_earned integer default 0,
  joined_at timestamptz default now(),
  unique(tournament_id, user_id)
);

-- ============================================================
-- ACHIEVEMENTS
-- ============================================================
create table public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  category text not null,
  requirement_type text not null,
  requirement_value integer not null default 1,
  reward_chips integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz default now()
);

-- ============================================================
-- USER ACHIEVEMENTS
-- ============================================================
create table public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  progress integer not null default 0,
  completed_at timestamptz,
  primary key(user_id, achievement_id)
);

-- ============================================================
-- CHIP TRANSACTIONS LEDGER
-- ============================================================
create table public.chip_transactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  room_id uuid references public.game_rooms(id),
  tournament_id uuid references public.tournaments(id),
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.game_rooms enable row level security;
alter table public.game_players enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_players enable row level security;
alter table public.user_achievements enable row level security;
alter table public.chip_transactions enable row level security;

-- Profiles: users can read all, only update/insert their own
create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Game rooms: everyone can view, authenticated users can create
create policy "Game rooms are viewable by everyone"
  on public.game_rooms for select using (true);

create policy "Authenticated users can insert game rooms"
  on public.game_rooms for insert with check (auth.role() = 'authenticated');

-- Game players: viewable by all, insert/update own
create policy "Game players are viewable"
  on public.game_players for select using (true);

create policy "Users can join games"
  on public.game_players for insert with check (auth.uid() = user_id or is_bot = true);

create policy "Users can update own game player"
  on public.game_players for update using (auth.uid() = user_id);

-- Tournaments: viewable by all
create policy "Tournaments are viewable"
  on public.tournaments for select using (true);

create policy "Authenticated users can join tournaments"
  on public.tournament_players for insert with check (auth.uid() = user_id);

create policy "Tournament players viewable"
  on public.tournament_players for select using (true);

-- Achievements: user can see own
create policy "Users can view own achievements"
  on public.user_achievements for select using (auth.uid() = user_id);

create policy "Users can insert own achievements"
  on public.user_achievements for insert with check (auth.uid() = user_id);

create policy "Users can update own achievements"
  on public.user_achievements for update using (auth.uid() = user_id);

-- Chip transactions: users can see own
create policy "Users can view own transactions"
  on public.chip_transactions for select using (auth.uid() = user_id);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, email, chips)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.email,
    5
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update profiles.updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table game_rooms;
alter publication supabase_realtime add table game_players;
alter publication supabase_realtime add table tournaments;

-- ============================================================
-- SEED: SPORTS
-- ============================================================
insert into public.sports (id, name, icon, available_from, call_items, is_licensed) values
  (
    'soccer',
    'Soccer / Football',
    '⚽',
    '2024-01-01',
    '["GOAL!","Penalty!","Red Card","Yellow Card","Corner Kick","Free Kick","Offside!","Hat Trick","Header!","Bicycle Kick","Penalty Shootout","Extra Time","Halftime","Own Goal","Stoppage Time","Keeper Save!","Crossbar!","Diving Tackle","Golden Boot","Clean Sheet","Counterattack","Through Ball","Nutmeg!","Rabona","Scissor Kick","Wall Pass","Long Shot","Chip Shot","Volley","Backheel","Overlap Run","High Press","False Nine","Sweeper Keeper","Tiki-Taka","Injury Time","VAR Check","Handball!","Dangerous Play","Simulation","Dead Ball","Drop Ball","Throw-in","Goal Kick","Kickoff","Aggregate Score","Away Goals","PK Save!","Panenka","Upper 90","Far Post","Near Post","Back of the Net","Worldie!","Screamer","Tap-in","Open Goal","Brace","Assist","Key Pass","Interception","Clearance","Block","Deflection","Rebound","Six Yard Box","Eighteen Yard Box","Center Circle","Pitch","Net","Dugout","Substitute","Captain","Armband","Boots","Champion!","Trophy!","Fans Erupt!","Stadium Roar","Final Whistle"]',
    false
  ),
  (
    'football',
    'American Football',
    '🏈',
    '2024-01-01',
    '["Touchdown!","Field Goal","Interception","Fumble","4th Down","Punt","Sack!","Blitz","Hail Mary","Spike the Ball","Two-Point Conversion","Onside Kick","Safety!","Fair Catch","Kickoff Return","Red Zone","First Down","False Start","Offsides","Pass Interference","Holding!","Roughing the Passer","Unnecessary Roughness","Delay of Game","Illegal Motion","Play Action","Shotgun Formation","Wildcat","Flea Flicker","Reverse","Screen Pass","Draw Play","Quarterback Sneak","No-Huddle","Hurry-Up Offense","Zone Coverage","Man Coverage","Zone Blitz","Cover 2","Nickel Defense","Dime Defense","3-4 Defense","4-3 Defense","Prevent Defense","Goal-Line Stand","Audible!","Timeout Called","Challenge Flag","Review!","Lateral","Shovel Pass","Bootleg","Roll-out","Scramble","End Zone Dance","Super Bowl","MVP","Pro Bowl","Championship","Lombardi Trophy","Ring of Honor","Hall of Fame","Record Breaker","Game Winner!","Walk-off FG","Overtime!","Sudden Death","Coin Toss","Goalposts","End Zone","Line of Scrimmage","50-Yard Line","Sideline"]',
    false
  ),
  (
    'basketball',
    'Basketball',
    '🏀',
    '2024-01-01',
    '["Slam Dunk!","3-Pointer!","Buzzer Beater","Fast Break","Alley-Oop","Steal!","Block!","Crossover","Fadeaway","Finger Roll","Jump Ball","Double Dribble","Traveling!","Goal Tending","Technical Foul","Flagrant Foul","And-One!","Ejection!","Zone Defense","Full-Court Press","Pick and Roll","Backdoor Cut","Give and Go","Triangle Offense","Motion Offense","Isolation Play","Post Up","Screen","Offensive Rebound","Put-Back","Tip-In","Free Throw","Charity Stripe","Nothing But Net","Swish!","Off the Board","Airball!","Brick!","Triple-Double","Double-Double","Stat Sheet Stuffer","Sixth Man","Bench Mob","Transition Basket","Corner Three","Mid-Range","Euro Step","Spin Move","Hesitation","Step-Back","Pull-Up Jumper","Floater","Teardrop","Outlet Pass","No-Look Pass","Behind the Back","Bullet Pass","Lob Pass","Clutch Time!","Last Shot","Overtime!","Win!","Championship!","MVP!","All-Star","Rookie","Veteran","Captain","Paint","Key","Three-Point Line","Half Court","Bench","Timeout Called","Challenge!","Review!","Officials"]',
    false
  ),
  (
    'hockey',
    'Ice Hockey',
    '🏒',
    '2024-01-01',
    '["GOAL!","Power Play","Penalty Shot","Hat Trick","Icing","Offsides!","Breakaway","Wrap-Around","One-Timer","Slap Shot","Wrist Shot","Backhand","Snap Shot","Deflection","Screen Shot","Five-Hole","Glove Save","Blocker Save","Pad Save","Poke Check","Penalty Kill","Short-Handed Goal","Empty Netter","Delayed Penalty","Coincidental Penalties","Elbowing","Boarding","Charging","Roughing","Slashing","Cross-Checking","Hooking","Holding","Interference","High-Sticking","Bench Minor","Major Penalty","Game Misconduct","Fighting!","Instigator","Face-Off","Winning the Draw","Neutral Zone","Defensive Zone","Offensive Zone","Blue Line","Red Line","Crease","Goaltender","Defenseman","Wing","Center","Fourth Line","Enforcer","Sniper","Playmaker","Stay-At-Home D","Puck Handler","Agitator","Captain","Zamboni!","Overtime!","Shootout","Winner!","Stanley Cup","Playoff Beard","Hat on Ice","Hat Trick Pucks","Loud Crowd","Sellout","Ice Chips","Penalty Box","Boards","Glass","Net"]',
    false
  ),
  (
    'baseball',
    'Baseball',
    '⚾',
    '2024-01-01',
    '["Home Run!","Strike!","Double Play","Walk-off","Grand Slam","No-Hitter!","Perfect Game","Triple!","Double!","Bunt","Stolen Base","Hit and Run","Sacrifice Fly","RBI","ERA","Strikeout Looking","Strikeout Swinging","Walk","Hit by Pitch","Wild Pitch","Passed Ball","Balk","Infield Fly","Obstruction","Interference","Ground Rule Double","Inside the Park HR","Pinch Hit","Pinch Run","Designated Hitter","Save","Blown Save","Hold","Closer","Setup Man","Starting Pitcher","Bullpen","Long Relief","Spot Starter","Opener","Curveball","Slider","Changeup","Fastball","Sinker","Cutter","Two-Seamer","Knuckleball","Splitter","Screwball","Pull Hitter","Opposite Field","Gap Shot","Line Drive","Fly Ball","Ground Ball","Pop-Up","Check Swing","Foul Tip","Foul Ball","Squeeze Play","Double Steal","Pick-Off!","Caught Stealing","Wild Throw","Error!","Fielding Gem","Diving Catch","Outfield Assist","Relay Throw","Seventh Inning Stretch","Extra Innings","World Series","MVP","Champion!"]',
    false
  ),
  (
    'cricket',
    'Cricket',
    '🏏',
    '2024-02-01',
    '["SIX!","FOUR!","Wicket!","Century!","LBW","Caught Out","Bowled Out","Run Out","Stumped!","Hit Wicket","No Ball","Wide","Bye","Leg Bye","Dead Ball","Duck","Golden Duck","King Pair","Hat Trick","Five-For","Over","Maiden Over","Economy Rate","Strike Rate","Run Rate","DRS Review","Umpire Decision","Soft Signal","On Field Decision","Ultra Edge","Hawk-Eye","Ball Tracking","Hot Spot","Snickometer","Third Umpire","Power Play","Death Overs","Batting Powerplay","Super Over","Tie","Day-Night Test","Pink Ball","Red Ball","White Ball","Spinner","Fast Bowler","Medium Pace","Swing Bowling","Seam Bowling","Reverse Swing","Leg Spin","Off Spin","Googly","Doosra","Carrom Ball","Yorker","Bouncer","Slower Ball","Full Toss","Good Length","Cover Drive","Pull Shot","Hook Shot","Cut Shot","Sweep","Reverse Sweep","Slog Sweep","Square Drive","On Drive","Straight Drive","Opening Pair","Middle Order","Lower Order","Tail-Ender","All-Rounder"]',
    false
  ),
  (
    'rugby',
    'Rugby',
    '🏉',
    '2024-02-01',
    '["Try!","Conversion","Penalty Goal","Drop Goal","Knock-On","Scrum","Lineout","Maul","Ruck","Tackle","High Tackle","Dangerous Play","Yellow Card","Red Card","Sin Bin","Set Piece","Driving Maul","Crash Ball","Chip Kick","Grubber Kick","Garryowen","Box Kick","Up and Under","Dummy Pass","Offload","Breakdown","Turnover!","Steal!","Jackal","Clear Out","Poach","Counter Ruck","No Binding","Not Releasing","Obstruction","Collapsed Scrum","Crooked Feed","Early Engagement","Wheeling","Scrum Penalty","Lineout Steal","Overthrow","Support Runner","Decoy Runner","Flat Pass","Spiral Kick","Torpedo Kick","Tee","Cross Bar","Between the Sticks","Flanker","Number 8","Scrum-Half","Fly-Half","Centre","Winger","Full-Back","Prop","Hooker","Lock","Blood Bin","Tactical Sub","Bench","Impact Player","Finisher","World Cup!","Six Nations","Super Rugby","Premiership","Grand Slam","Grand Final","Home Ground","Turnover Try","Length of Field","Classic Try"]',
    false
  ),
  (
    'tennis',
    'Tennis',
    '🎾',
    '2024-03-01',
    '["ACE!","Double Fault","Break Point","Match Point","Deuce","Advantage","Love-All","Tiebreak","Grand Slam","Bagel","Breadstick","Fault","Let","Net Cord","Out!","In!","Baseline Rally","Approach Shot","Drop Shot","Lob","Smash!","Half Volley","Volley","Return Winner","Passing Shot","Cross-Court","Down the Line","Inside-Out Forehand","Inside-In Forehand","Backhand Slice","Kick Serve","Flat Serve","Slice Serve","Topspin","Slice","Moonball","Chip and Charge","Serve and Volley","Baseliner","All-Court","Wildcard","Seeded Player","Top Seed","Qualifier","Lucky Loser","Walkover","Retired","Default","Rain Delay","Night Session","Hawk-Eye!","Challenge!","In on Review","Out on Review","Used All Challenges","Quiet Please","New Balls Please","Time Violation","Code Violation","Warning","Wimbledon","US Open","French Open","Australian Open","Davis Cup","ATP","WTA","World No. 1","Masters","Year-End Champion"]',
    false
  ),
  (
    'golf',
    'Golf',
    '⛳',
    '2024-03-01',
    '["Hole in One!","Eagle!","Birdie!","Par","Bogey","Double Bogey","Triple Bogey","Albatross","Condor","Chip-In!","Bunker Shot","Flop Shot","Punch Shot","Stinger","Draw","Fade","Hook","Slice","Shank!","Thin Shot","Fat Shot","Topped","Skulled","Pure Strike","Flush!","Links Course","Parkland","Desert Course","Mountain Course","Seaside","Fairway","Rough","Deep Rough","Fringe","Apron","Green","Putting Surface","Collar","Pin High","Left of the Flag","Right of the Flag","Short","Long","Back Spin","Top Spin","Side Spin","Ball Mark","Divot","Drop Zone","Relief","Unplayable Lie","Penalty Stroke","Water Hazard","OB!","Lost Ball","Provisional","Embedded Ball","Ground Under Repair","The Masters","US Open","The Open","PGA Championship","Players Championship","Ryder Cup","Solheim Cup","Presidents Cup","Walker Cup","Curtis Cup","Major Winner!","World Ranking","Tour Card","Q School","Champion!"]',
    false
  ),
  (
    'mma',
    'MMA / UFC',
    '🥊',
    '2024-04-01',
    '["KO!","TKO!","Submission","Rear Naked Choke","Armbar","Triangle Choke","Guillotine","Kimura","Anaconda Choke","D''Arce Choke","Heel Hook","Kneebar","Calf Slicer","Arm Triangle","Body Triangle","Takedown!","Slam!","Sprawl","Clinch","Body Lock","Jab","Cross","Hook","Uppercut","Overhand","Body Shot","Leg Kick","Head Kick","Spinning Back Kick","Flying Knee","Spinning Elbow","Superman Punch","Overhand Right","1-2 Combo","Jab Cross Hook","Ground and Pound","Hammer Fists","Elbows!","Mounted Punches","Rained Down Blows","Points Deduction","Eye Poke","Groin Strike","Head Butt","Illegal Strike","Referee Stoppage","Doctor Stoppage","Corner Stoppage","Fighter Taps","Passes Out","Decision Win","Unanimous Decision","Split Decision","Majority Decision","Draw","No Contest","DQ Loss","Overturned","Drug Test Fail","Weight Miss","UFC","Bellator","ONE FC","PFL","RIZIN","Belt Defense","Title Fight","Main Event","Co-Main Event","Walk-Out","Championship Win!","Interim Title","Unified Champion","P4P King","Legend"]',
    false
  );
