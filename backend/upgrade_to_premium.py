"""
Actualizar usuario a premium vía API
"""
import requests

# Login primero
login_data = {
    "username": "premium",
    "password": "premium123"
}

response = requests.post("http://localhost:8000/api/auth/login", data=login_data)
if response.status_code == 200:
    token = response.json()["access_token"]
    
    # Upgrade to premium
    headers = {"Authorization": f"Bearer {token}"}
    upgrade_response = requests.post("http://localhost:8000/api/auth/upgrade-premium", headers=headers)
    
    if upgrade_response.status_code == 200:
        print("✅ Usuario actualizado a premium!")
        print(upgrade_response.json())
    else:
        print(f"❌ Error: {upgrade_response.text}")
else:
    print(f"❌ Error login: {response.text}")
