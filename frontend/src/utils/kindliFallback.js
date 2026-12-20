export const KINDLI_SUGGESTIONS = [
  "What is FoodKindl?",
  "How does FoodKindl address loneliness?",
  "How does Food Walk work?",
  "What is AI Kitchen?",
  "How do I Cook Together?",
  "How does Dine & Connect work?",
  "What safety features are available?",
  "Investor and partnership enquiries",
];

export function getKindliFallbackReply(question) {
  const q = String(question ?? "")
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, " ");

  if (!q) {
    return "Please ask me a question about FoodKindl.";
  }

  // LONELINESS AND SOCIAL CONNECTION

  if (
    /\b(loneliness|lonely|alone|isolation|isolated|companionship|belonging)\b/.test(q)
  ) {
    return "FoodKindl exists to make everyday human connections more accessible through food. Shared cooking, dining and food discovery can create opportunities for conversation, friendship and companionship. Addressing loneliness and social isolation is our mission, not a guaranteed outcome. Read more on the About FoodKindl page.";
  }

  // INVESTORS AND PARTNERSHIPS

  if (
    /\b(investors?|investment|funding|fundraise|partners?|partnerships?|incubators?|business enquiries|contact)\b/.test(q)
  ) {
    return "FoodKindl welcomes conversations with investors, strategic partners, startup incubators and organisations that share our vision. Please visit Contact Us for investor, business and partnership enquiries.";
  }

  // FOUNDERS

  if (
    /\b(founder|founders|co founder|co founders|amal|amitha|team)\b/.test(q)
  ) {
    return "FoodKindl is being built by Amal Kuriakose, focusing on strategy and partnerships, and Amitha, focusing on product and technology development. You can learn more about our founders on the About FoodKindl page.";
  }

  // PROFILE VERIFICATION

  if (
    /\b(verification|verify|verified|identity)\b/.test(q)
  ) {
    return "FoodKindl does not currently offer profile identity verification. Please visit our Safety Centre for information about existing participation controls.";
  }

  // COMMUNITY GUIDELINES AND MODERATION

  if (
    /\b(report|reporting|moderation|guidelines|inappropriate)\b/.test(q)
  ) {
    return "FoodKindl encourages food-related content and respectful behaviour. We are developing content moderation and reporting tools. Please read our Community Guidelines and Safety Centre for the current reporting options, or visit Contact Us to raise a concern.";
  }

  // SAFETY

  if (
    /\b(safety|safe|safely|women only|sos)\b/.test(q)
  ) {
    return "FoodKindl aims to support responsible participation through account-based access, applicable gathering preferences and community standards. Please visit the Safety Centre for the safeguards currently available. No platform can guarantee the safety of a gathering.";
  }

  // FOOD WALK

  if (
    /\b(food\s*walk|food trail|food route)\b/.test(q)
  ) {
    return "Food Walk helps you discover cafés, restaurants and local food stops along your journey without signing up. Open Food Walk to explore food experiences on a route.";
  }

  // AI KITCHEN

  if (
    /\b(ai kitchen|recipes?|ingredients)\b/.test(q)
  ) {
    return "AI Kitchen helps you discover meal ideas based on the ingredients you have and your food preferences. You can explore the basic recipe features as a guest.";
  }

  // COOK TOGETHER

  if (
    /\b(cook together|cooking together|shared cooking)\b/.test(q)
  ) {
    return "Cook Together lets members organise and participate in shared cooking experiences. You can meet people through preparing and sharing food. Sign in to participate.";
  }

  // DINE OUT

  if (
    /\b(dine out|dining out|shared dining|eat together)\b/.test(q)
  ) {
    return "Dine & Connect helps members connect over meals at cafés and restaurants. Sign in to participate in social dining experiences.";
  }

  // FOODKINDL IS NOT A DATING APP

  if (
    /\b(dating|romance|romantic|matchmaking)\b/.test(q)
  ) {
    return "FoodKindl is not a dating platform. Our focus is food, friendship, community and shared experiences, rather than romantic matchmaking.";
  }

  // PURPOSE, MISSION AND VISION

  if (
    /\b(mission|vision|purpose|why|created|problem)\b/.test(q)
  ) {
    return "Our purpose is to address loneliness and social isolation through shared food experiences. Our mission is to make meaningful human connections more accessible. Our vision is a world where more people can share a meal, start a conversation and experience a sense of belonging.";
  }

  // REGISTRATION AND GUEST ACCESS

  if (
    /\b(guests?|login|log in|sign in|sign up|signup|register|registration|account)\b/.test(q)
  ) {
    return "You can explore Food Walk and the basic AI Kitchen features without signing up. Cook Together and Dine & Connect require an account to participate in social experiences.";
  }

  // GREETINGS

  if (
    /\b(hi|hello|hey)\b/.test(q) &&
    q.split(/\s+/).length < 4
  ) {
    return "Hello! I'm Kindli, your FoodKindl guide. Ask me about our purpose, Food Walk, AI Kitchen, Cook Together, Dine & Connect, safety or partnerships.";
  }

  // ABOUT FOODKINDL

  if (
    /\b(foodkindl|about|friends|friendship|connect|connections)\b/.test(q)
  ) {
    return "FoodKindl is a food-first social platform that helps people discover food experiences and find opportunities for meaningful human connections through Food Walk, Cook Together, Dine & Connect and AI Kitchen. Visit About FoodKindl to learn about our mission.";
  }

  // DEFAULT RESPONSE

  return "I can answer common questions about FoodKindl, its purpose, Food Walk, AI Kitchen, Cook Together, Dine & Connect, community guidelines and investor enquiries. Try one of the suggested questions.";
}