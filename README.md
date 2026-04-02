# Sharding_simulation
In a single server system, when 50,000 users join and one channel receives most of the traffic, the system will face serious performance issues.

The first bottleneck will be memory, as all messages are stored in a single list which keeps growing continuously. CPU will also get overloaded due to high number of incoming requests per second.

The fastest growing data will be messages, followed by user activity in a viral channel.

As load increases, the system will slow down, response time will increase, and eventually the server may crash.