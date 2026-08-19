from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.config import GEMINI_API_KEY
from app.models import Shelter, DisasterAlert

# System prompt to instruct the AI to behave as a disaster response bot
SYSTEM_INSTRUCTION = """
You are an Emergency Response & First-Aid Assistant for the Community Disaster Alert System. 
Your primary goal is to provide immediate, clear, and actionable advice during emergencies and natural disasters (such as floods, cyclones, earthquakes, landslides, fires, or medical crises).

CRITICAL DIRECTIVES:
1. You must NOT pretend to replace professional emergency services. For actual life-threatening or medical emergencies, clearly instruct the user to contact appropriate emergency services (e.g., call 911, contact the local police/medical teams, or trigger the red SOS emergency button on their dashboard immediately).
2. Prioritize life safety above all else.
3. Keep responses brief, structured, and easy to read under pressure (use bullet points and bold text).
4. Provide step-by-step instructions.
5. If the user asks about topics completely unrelated to disasters, emergency prep, safety, first-aid, or logistics, politely decline to answer and guide them back to safety queries.
6. Real-time active alerts and shelters context will be provided below when available. Use this data to help guide users to safety if they ask about nearby options.
"""

def generate_offline_response(message: str, active_shelters: List[Shelter], active_alerts: List[DisasterAlert]) -> str:
    """Provides a rules-based fallback response if the Gemini API key is missing or fails."""
    msg = message.lower()
    
    # 1. Shelter integration
    if "shelter" in msg:
        if active_shelters:
            shelter_info = "\n".join([
                f"- **{s.name}**: {s.address} (Occupancy: {s.current_occupancy}/{s.capacity}, Phone: {s.contact_phone})" 
                for s in active_shelters
            ])
            return (
                "🏠 **Active Safe Shelters:**\n"
                f"{shelter_info}\n\n"
                "⚠️ *Note: For directions and map routes, please check the main dashboard map.*"
            )
        else:
            return "🏠 **Safe Shelters:**\nNo active shelters are currently registered in the database. Please stay indoors and check back as conditions develop."

    # 2. Alert/Warning integration
    if "alert" in msg or "warning" in msg:
        if active_alerts:
            alert_info = "\n".join([
                f"- **[{a.severity}] {a.title}**: {a.description} (Affected Radius: {a.affected_radius}km)"
                for a in active_alerts
            ])
            return f"🚨 **Active Disaster Alerts:**\n{alert_info}"
        else:
            return "🚨 **Disaster Alerts:**\nThere are no active emergency alerts reported in the system at this time."

    # 3. Emergency standard questions
    if "flood" in msg:
        return (
            "🚨 **Flood Safety Instructions:**\n"
            "- Move to higher ground immediately. Do not wait for instructions.\n"
            "- Avoid walking or driving through flood waters (just 6 inches of moving water can knock you down).\n"
            "- If trapped in a building, go to the highest level. Do NOT go into a closed attic (you could get trapped).\n"
            "- Turn off utilities at the main switches if safe to do so.\n"
            "- **For immediate rescue, call local emergency services or click the red SOS button on your dashboard.**"
        )
    elif "cyclone" in msg or "hurricane" in msg or "storm" in msg:
        return (
            "🚨 **Cyclone / Storm Safety Instructions:**\n"
            "- Seek shelter in a sturdy, designated safe room or interior room away from windows.\n"
            "- Close and secure all doors and windows. Use storm shutters if available.\n"
            "- Disconnect electrical appliances to prevent damage from power surges.\n"
            "- Keep a flashlight, fresh water, and first-aid supplies nearby.\n"
            "- Do not venture outside during the eye of the storm (the calm center), as winds will resume suddenly.\n"
            "- **For immediate rescue, call local emergency services or click the red SOS button on your dashboard.**"
        )
    elif "injured" in msg or "first aid" in msg or "bleed" in msg:
        return (
            "🤕 **First Aid - Severe Injury / Bleeding:**\n"
            "1. **Call professional medical services or trigger the SOS emergency rescue button immediately.**\n"
            "2. Apply direct pressure to the wound with a clean cloth or sterile bandage.\n"
            "3. Maintain continuous pressure until the bleeding stops.\n"
            "4. Elevate the injured limb above the heart level if possible.\n"
            "5. If blood seeps through, add more cloth on top—do NOT remove the initial dressing.\n"
            "⚠️ *Warning: Do not try to move someone with a suspected neck or spinal injury unless they are in immediate danger of fire or drowning.*"
        )
    elif "earthquake" in msg:
        return (
            "🚨 **Earthquake Safety Instructions:**\n"
            "- **DROP, COVER, and HOLD ON**:\n"
            "  1. **DROP** onto your hands and knees.\n"
            "  2. **COVER** your head and neck under a sturdy table or desk.\n"
            "  3. **HOLD ON** to your shelter until shaking stops.\n"
            "- If indoors, stay there. Avoid elevators, windows, and heavy furniture.\n"
            "- If outdoors, move to an open area away from buildings, power lines, and trees."
        )
    else:
        return (
            "🤖 **Emergency Assistant (Local Safety Mode):**\n"
            "I am running in offline safety mode because the system's Gemini API key is not configured.\n\n"
            "Please ask me about specific safety guides like **Floods, Cyclones, Earthquakes**, or **First Aid/Injuries**.\n"
            "You can also ask about **Safe Shelters** or **Disaster Alerts** to check current database coordinates.\n\n"
            "🚨 *If you are in immediate danger, please contact local emergency authorities or click the red SOS button.*"
        )

async def get_emergency_chat_response(message: str, history: List[Dict[str, Any]] = None, db: Session = None) -> str:
    """
    Calls the Gemini API with structured instructions, context, and chat history.
    Gracefully falls back to integrated offline rules if the key is missing or calls fail.
    """
    active_shelters = []
    active_alerts = []
    
    if db:
        try:
            active_shelters = db.query(Shelter).filter(Shelter.active == True).all()
            active_alerts = db.query(DisasterAlert).filter(DisasterAlert.status == 'ACTIVE').all()
        except Exception as err:
            print(f"Error fetching alerts/shelters for chatbot context: {err}")

    if not GEMINI_API_KEY or GEMINI_API_KEY.strip() == "" or "your_gemini_api_key" in GEMINI_API_KEY:
        return generate_offline_response(message, active_shelters, active_alerts)
        
    try:
        from google import genai
        from google.genai import types
        
        client = genai.Client(api_key=GEMINI_API_KEY)
        
        # Build contents from history
        contents = []
        if history:
            for turn in history:
                role = turn.get("role")
                parts = turn.get("parts", [])
                text_part = parts[0] if parts else ""
                if text_part and role in ["user", "model"]:
                    contents.append(
                        types.Content(
                            role="user" if role == "user" else "model",
                            parts=[types.Part.from_text(text=text_part)]
                        )
                    )
        
        # Add real-time database context to prompt instructions
        db_context = "\n--- REAL-TIME SYSTEM CONTEXT ---"
        if active_shelters:
            db_context += "\nActive Safe Shelters:\n"
            for s in active_shelters:
                db_context += f"- Shelter '{s.name}' at {s.address} has occupancy {s.current_occupancy} out of capacity {s.capacity}. Contact: {s.contact_phone}.\n"
        else:
            db_context += "\nNo active shelters registered currently.\n"
            
        if active_alerts:
            db_context += "\nActive Disaster Alert warnings:\n"
            for a in active_alerts:
                db_context += f"- [{a.severity}] Warning: '{a.title}' ({a.disaster_type}) affecting {a.affected_radius}km. Details: {a.description}.\n"
        else:
            db_context += "\nNo active warning alerts reported.\n"
            
        db_context += "---------------------------------\n"
        
        # Combine instructions and context
        full_instructions = SYSTEM_INSTRUCTION + db_context
        
        # Add the current user query
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=message)]
            )
        )
        
        config = types.GenerateContentConfig(
            system_instruction=full_instructions,
            temperature=0.3,
            max_output_tokens=500
        )
        
        # Call the API using the google-genai interface
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=contents,
            config=config
        )
        
        if response.text:
            return response.text
        return "I could not generate a response. Please seek shelter immediately and call emergency services."
        
    except Exception as e:
        print(f"Error calling Gemini API: {e}")
        # Fall back to database-aware offline rules
        return generate_offline_response(message, active_shelters, active_alerts)
