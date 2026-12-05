import sys

from backend.domain.devices.factory import create_device
from backend.domain.workshop.workshop import Workshop
from backend.app.users.user_service import UserManager
from backend.domain.errors import Conflict, AuthenticationError, ValidationError, NotFound


def smoke_test():
    w = Workshop("Main Workshop", "1st Street", 10.0)
    w.add_device(create_device("mechanical", "ABC12345", [8, 6, 7], 500, classification="A"))
    w.add_device(create_device("electrical", "xyz00001", [4, 4], 1000, consumption_kw_h=100))

    assert [d.id for d in w.list_devices()] == ["ABC12345", "XYZ00001"]
    assert round(w.get_device("abc12345").calculate_final_price(10.0), 2) == 510.5
    assert round(w.get_device("XYZ00001").calculate_final_price(10.0), 2) == 1048.0
    assert round(w.calculate_total_price(), 2) == 1558.5
    assert w.list_ids_with_fewest_hours() == ["XYZ00001"]

    bad_calls = (
        lambda: w.add_device(create_device("mechanical", "ABC12345", [1], 500, classification="B")),
        lambda: w.get_device("NOP00000"),
        lambda: create_device("mechanical", "123", [1], 500, classification="A"),
    )
    for bad in bad_calls:
        try:
            bad()
        except (Conflict, NotFound, ValidationError) as e:
            print("OK, expected error:", e)
        else:
            raise SystemExit("This call should have failed")

    w.remove_device("abc12345")
    assert len(w.list_devices()) == 1

    users = UserManager()
    users.authenticate("Admin", "admin")
    for _ in range(3):
        try:
            users.authenticate("taller", "wrong")
        except AuthenticationError:
            pass
    try:
        users.authenticate("taller", "prueba")
    except AuthenticationError as e:
        print("OK, lockout:", e)
    else:
        raise SystemExit("The account should be locked")

    print("\nAll tests passed.")


def menu():
    w = Workshop("Workshop", "Address", float(input("Hourly rate: ")))
    while True:
        op = input("\n1) Add  2) List  3) Remove  4) Total price  5) Fewest hours  0) Exit > ")
        try:
            if op == "1":
                t = input("Type (mechanical/electrical): ")
                device_id = input("ID (e.g., ABC12345): ")
                hours = [int(x) for x in input("Hours per day (e.g., 8,6,7): ").split(",")]
                price = float(input("Initial price (100-3000): "))
                if t.strip().lower() == "mechanical":
                    d = create_device(t, device_id, hours, price,
                                      classification=input("Classification (A/B/C): "))
                else:
                    d = create_device(t, device_id, hours, price,
                                      consumption_kw_h=float(input("Consumption Kw/h: ")))
                w.add_device(d)
            elif op == "2":
                for d in w.list_devices():
                    print(d.id, d.label, d.details(), f"{d.calculate_final_price(w.hourly_rate):.2f}")
            elif op == "3":
                w.remove_device(input("ID: "))
            elif op == "4":
                print(f"{w.calculate_total_price():.2f}")
            elif op == "5":
                print(w.list_ids_with_fewest_hours())
            elif op == "0":
                break
        except (Conflict, NotFound, ValidationError, ValueError) as e:
            print("Error:", e)


if __name__ == "__main__":
    menu() if "--menu" in sys.argv else smoke_test()