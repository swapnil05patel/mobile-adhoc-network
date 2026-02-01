# device_discovery.py
import socket
from utils import get_local_ip

def discover_devices(subnet="255.255.255.0"):
    """
    Returns a list of IPs in the same LAN subnet
    Simple ping scan for demonstration
    """
    my_ip = get_local_ip()
    ip_list = []
    base_ip = ".".join(my_ip.split(".")[:-1]) + "."
    for i in range(1, 255):
        ip = base_ip + str(i)
        if ip != my_ip:
            ip_list.append(ip)
    return ip_list
