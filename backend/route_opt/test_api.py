import os
from dotenv import load_dotenv
import googlemaps
import datetime

# Load environment variables
load_dotenv()

def test_api():
    api_key = os.getenv("GOOGLE_MAPS_API_KEY")
    print(f"🔑 Checking API Key...")
    
    if not api_key:
        print("❌ Error: GOOGLE_MAPS_API_KEY not found in .env file")
        return

    print(f"ℹ️  Key found: {api_key[:5]}...{api_key[-5:]}")

    try:
        # Initialize client
        gmaps = googlemaps.Client(key=api_key)
        
        # Test 1: Directions API
        print("\n🚗 Testing Directions API...")
        # Using coordinates from the project (Taichung)
        origin = (24.1477, 120.6736) # Depot
        destination = (24.163, 120.643) # A patient location
        
        directions_result = gmaps.directions(
            origin, 
            destination, 
            mode="driving", 
            departure_time=datetime.datetime.now()
        )
        
        if directions_result:
            print("✅ Directions API: Success!")
            print(f"   Route found: {directions_result[0]['summary']}")
        else:
            print("⚠️ Directions API: Returned empty result (but no error)")

        # Test 2: Distance Matrix API
        print("\n📏 Testing Distance Matrix API...")
        matrix_result = gmaps.distance_matrix(
            [origin], 
            [destination], 
            mode="driving"
        )
        
        if matrix_result['status'] == 'OK':
            print("✅ Distance Matrix API: Success!")
            element = matrix_result['rows'][0]['elements'][0]
            if element['status'] == 'OK':
                print(f"   Distance: {element['distance']['text']}")
                print(f"   Duration: {element['duration']['text']}")
            else:
                 print(f"   Element Status: {element['status']}")
        else:
            print(f"❌ Distance Matrix API Error: {matrix_result['status']}")

    except Exception as e:
        print(f"\n❌ API Call Failed: {str(e)}")
        print("\nPossible causes:")
        print("1. API Key is invalid")
        print("2. 'Directions API' or 'Distance Matrix API' is not enabled in Google Cloud Console")
        print("3. Billing is not enabled on the Google Cloud Project")

if __name__ == "__main__":
    test_api()
