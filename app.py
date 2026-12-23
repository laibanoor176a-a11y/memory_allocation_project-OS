
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)


# HOME PAGE
@app.route("/")
def home():
    return render_template("index.html")


# FIRST FIT ALGORITHM
def first_fit(blocks, processes):

    memory = blocks.copy()
    results = []

    for process in processes:

        allocated = False

        for i in range(len(memory)):

            if memory[i] >= process["size"]:

                results.append({
                    "process": process["id"],
                    "size": process["size"],
                    "block": f"B{i + 1}",
                    "block_size": memory[i],
                    "fragmentation": memory[i] - process["size"],
                    "status": "Allocated"
                })

                memory[i] = 0
                allocated = True
                break

        if not allocated:

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": "Not Allocated",
                "block_size": 0,
                "fragmentation": 0,
                "status": "Failed"
            })

    return results


# BEST FIT ALGORITHM
def best_fit(blocks, processes):

    memory = blocks.copy()
    results = []

    for process in processes:

        suitable = [
            i for i in range(len(memory))
            if memory[i] >= process["size"]
        ]

        if suitable:

            index = min(suitable, key=lambda i: memory[i])

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": f"B{index + 1}",
                "block_size": memory[index],
                "fragmentation": memory[index] - process["size"],
                "status": "Allocated"
            })

            memory[index] = 0

        else:

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": "Not Allocated",
                "block_size": 0,
                "fragmentation": 0,
                "status": "Failed"
            })

    return results


# WORST FIT ALGORITHM
def worst_fit(blocks, processes):

    memory = blocks.copy()
    results = []

    for process in processes:

        suitable = [
            i for i in range(len(memory))
            if memory[i] >= process["size"]
        ]

        if suitable:

            index = max(suitable, key=lambda i: memory[i])

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": f"B{index + 1}",
                "block_size": memory[index],
                "fragmentation": memory[index] - process["size"],
                "status": "Allocated"
            })

            memory[index] = 0

        else:

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": "Not Allocated",
                "block_size": 0,
                "fragmentation": 0,
                "status": "Failed"
            })

    return results


# NEXT FIT ALGORITHM
def next_fit(blocks, processes):

    memory = blocks.copy()
    results = []

    pointer = 0
    n = len(memory)

    for process in processes:

        allocated = False

        for j in range(n):

            index = (pointer + j) % n

            if memory[index] >= process["size"]:

                results.append({
                    "process": process["id"],
                    "size": process["size"],
                    "block": f"B{index + 1}",
                    "block_size": memory[index],
                    "fragmentation": memory[index] - process["size"],
                    "status": "Allocated"
                })

                memory[index] = 0

                pointer = (index + 1) % n
                allocated = True
                break

        if not allocated:

            results.append({
                "process": process["id"],
                "size": process["size"],
                "block": "Not Allocated",
                "block_size": 0,
                "fragmentation": 0,
                "status": "Failed"
            })

    return results


# INPUT VALIDATION
def validate_data(data):

    if not isinstance(data, dict):
        raise ValueError("Invalid input data!")

    try:

        total_memory = int(data["total_memory"])

        blocks = [
            int(x) for x in data["blocks"]
        ]

        processes = [
            {
                "id": p["id"].strip(),
                "size": int(p["size"])
            }
            for p in data["processes"]
        ]

    except (KeyError, TypeError, ValueError, AttributeError):
        raise ValueError("Invalid input data!")

    if total_memory <= 0:
        raise ValueError("Total memory must be positive!")

    if not blocks:
        raise ValueError("Please add memory blocks!")

    if not processes:
        raise ValueError("Please add processes!")

    if any(block <= 0 for block in blocks):
        raise ValueError("Block sizes must be positive!")

    if any(
        process["size"] <= 0 or not process["id"]
        for process in processes
    ):
        raise ValueError("Invalid process details!")

    ids = [p["id"].lower() for p in processes]

    if len(set(ids)) != len(ids):
        raise ValueError("Process IDs must be unique!")

    if sum(blocks) > total_memory:
        raise ValueError(
            "Total block size cannot exceed total memory!"
        )

    return total_memory, blocks, processes


# CALCULATE MEMORY STATISTICS
def calculate_statistics(total_memory, blocks, results):

    allocated = [
        r for r in results
        if r["status"] == "Allocated"
    ]

    failed = [
        r for r in results
        if r["status"] == "Failed"
    ]

    allocated_memory = sum(
        r["size"] for r in allocated
    )

    used_block_memory = sum(
        r["block_size"] for r in allocated
    )

    fragmentation = sum(
        r["fragmentation"] for r in allocated
    )

    free_memory = total_memory - used_block_memory

    utilization = (
        allocated_memory / total_memory
    ) * 100

    return {
        "allocated_count": len(allocated),
        "failed_count": len(failed),
        "allocated_memory": allocated_memory,
        "used_block_memory": used_block_memory,
        "free_memory": free_memory,
        "fragmentation": fragmentation,
        "utilization": round(utilization, 2)
    }


# SINGLE SIMULATION
@app.route("/simulate", methods=["POST"])
def simulate():

    try:

        data = request.get_json(silent=True)

        total_memory, blocks, processes = validate_data(data)

        algorithm = data.get("algorithm")

        algorithms = {
            "first": first_fit,
            "best": best_fit,
            "worst": worst_fit,
            "next": next_fit
        }

        if algorithm not in algorithms:
            raise ValueError("Invalid allocation algorithm!")

        results = algorithms[algorithm](blocks, processes)

        statistics = calculate_statistics(
            total_memory,
            blocks,
            results
        )

        return jsonify({
            "algorithm": algorithm,
            "results": results,
            "statistics": statistics
        })

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400


# COMPARE ALL FOUR ALGORITHMS
@app.route("/compare", methods=["POST"])
def compare_algorithms():

    try:

        data = request.get_json(silent=True)

        total_memory, blocks, processes = validate_data(data)

        algorithms = {
            "First Fit": first_fit,
            "Best Fit": best_fit,
            "Worst Fit": worst_fit,
            "Next Fit": next_fit
        }

        comparison = []

        for name, algorithm_function in algorithms.items():

            results = algorithm_function(blocks, processes)

            statistics = calculate_statistics(
                total_memory,
                blocks,
                results
            )

            comparison.append({

                "algorithm": name,

                "allocated": statistics["allocated_count"],

                "failed": statistics["failed_count"],

                "allocated_memory": statistics["allocated_memory"],

                "fragmentation": statistics["fragmentation"],

                "utilization": statistics["utilization"],

                "results": results

            })

        return jsonify({
            "comparison": comparison
        })

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400


# RUN APPLICATION
if __name__ == "__main__":

    app.run(debug=True)
