
// MEMORY DATA
let blocks = [];
let processes = [];


// 1. ADD MEMORY BLOCK
function addBlock() {

    const size = Number(
        document.getElementById("blockSize").value
    );

    if (!Number.isInteger(size) || size <= 0) {
        alert("Please enter a valid block size!");
        return;
    }

    blocks.push(size);

    document.getElementById("blockSize").value = "";

    displayBlocks();
    hideResults();
}


// 2. DISPLAY MEMORY BLOCKS
function displayBlocks() {

    const table = document.getElementById("blockTable");

    table.innerHTML = "";

    if (blocks.length === 0) {

        const row = table.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 3;
        cell.textContent = "No memory blocks added yet.";

        return;
    }

    blocks.forEach((size, index) => {

        const row = table.insertRow();

        row.insertCell().textContent = `B${index + 1}`;

        row.insertCell().textContent = `${size} KB`;

        const actionCell = row.insertCell();

        const button = document.createElement("button");

        button.textContent = "Remove";
        button.className = "delete-btn";

        button.onclick = () => removeBlock(index);

        actionCell.appendChild(button);

    });

}


// 3. REMOVE MEMORY BLOCK
function removeBlock(index) {

    blocks.splice(index, 1);

    displayBlocks();

    hideResults();
}


// 4. ADD PROCESS
function addProcess() {

    const id = document.getElementById("processId").value.trim();

    const size = Number(
        document.getElementById("processSize").value
    );

    if (id === "" || !Number.isInteger(size) || size <= 0) {

        alert("Please enter valid Process ID and Size!");

        return;
    }

    const exists = processes.some(
        p => p.id.toLowerCase() === id.toLowerCase()
    );

    if (exists) {

        alert("Process ID already exists!");

        return;
    }

    processes.push({
        id: id,
        size: size
    });

    document.getElementById("processId").value = "";

    document.getElementById("processSize").value = "";

    displayProcesses();

    hideResults();

}


// 5. DISPLAY PROCESSES
function displayProcesses() {

    const table = document.getElementById("processTable");

    table.innerHTML = "";

    if (processes.length === 0) {

        const row = table.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 3;

        cell.textContent = "No processes added yet.";

        return;
    }

    processes.forEach((process, index) => {

        const row = table.insertRow();

        row.insertCell().textContent = process.id;

        row.insertCell().textContent = `${process.size} KB`;

        const actionCell = row.insertCell();

        const button = document.createElement("button");

        button.textContent = "Remove";

        button.className = "delete-btn";

        button.onclick = () => removeProcess(index);

        actionCell.appendChild(button);

    });

}


// 6. REMOVE PROCESS
function removeProcess(index) {

    processes.splice(index, 1);

    displayProcesses();

    hideResults();

}


// 7. HIDE OLD RESULTS
function hideResults() {

    document.getElementById("resultsSection").hidden = true;

    document.getElementById("comparisonResults").hidden = true;

    document.getElementById("errorMessage").textContent = "";

    document.getElementById("comparisonError").textContent = "";

}


// 8. START SIMULATION
async function startSimulation() {

    const totalMemory = Number(
        document.getElementById("totalMemory").value
    );

    const algorithm = document.getElementById("algorithm").value;

    const errorMessage = document.getElementById("errorMessage");

    const simulateBtn = document.getElementById("simulateBtn");

    errorMessage.textContent = "";

    if (!Number.isInteger(totalMemory) || totalMemory <= 0) {

        errorMessage.textContent = "Enter valid total memory!";

        return;
    }

    if (blocks.length === 0) {

        errorMessage.textContent = "Please add memory blocks!";

        return;
    }

    if (processes.length === 0) {

        errorMessage.textContent = "Please add processes!";

        return;
    }

    const totalBlockSize = blocks.reduce(
        (sum, size) => sum + size, 0
    );

    if (totalBlockSize > totalMemory) {

        errorMessage.textContent =
            "Total block size cannot exceed total memory!";

        return;
    }

    simulateBtn.disabled = true;

    simulateBtn.textContent = "Simulating...";

    try {

        const response = await fetch("/simulate", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                total_memory: totalMemory,

                blocks: blocks,

                processes: processes,

                algorithm: algorithm

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.error || "Simulation failed!");

        }

        displayResults(data, totalMemory);

    }

    catch (error) {

        errorMessage.textContent = error.message;

        console.error(error);

    }

    finally {

        simulateBtn.disabled = false;

        simulateBtn.textContent = "Start Simulation";

    }

}


// 9. DISPLAY SIMULATION RESULTS
function displayResults(data, totalMemory) {

    const results = data.results;

    const statistics = data.statistics;

    const allocated = results.filter(
        result => result.status === "Allocated"
    );

    const failed = results.filter(
        result => result.status === "Failed"
    );

    document.getElementById("resultsSection").hidden = false;

    const names = {

        first: "First Fit",

        best: "Best Fit",

        worst: "Worst Fit",

        next: "Next Fit"

    };

    document.getElementById("selectedAlgorithm").textContent =
        names[data.algorithm];

    document.getElementById("totalMemoryResult").textContent =
        totalMemory + " KB";

    document.getElementById("allocatedCount").textContent =
        `${allocated.length} / ${processes.length}`;

    document.getElementById("allocatedMemory").textContent =
        statistics.allocated_memory + " KB";

    document.getElementById("freeMemory").textContent =
        statistics.free_memory + " KB";

    document.getElementById("usedBlockMemory").textContent =
        statistics.used_block_memory + " KB";

    document.getElementById("fragmentation").textContent =
        statistics.fragmentation + " KB";

    document.getElementById("utilization").textContent =
        statistics.utilization + "%";


    // PROGRESS BAR
    const progress = document.getElementById("utilizationProgress");

    progress.style.width =
        Math.min(100, statistics.utilization) + "%";

    document.getElementById("progressLabel").textContent =
        statistics.utilization + "% Memory Used";


    // VISUALIZATION AND TABLES
    displayMemoryBlocks(results);

    displayResultTable(results);


    // SUMMARY
    document.getElementById("successSummary").textContent =
        "Successfully Allocated: " + allocated.length;

    document.getElementById("failedSummary").textContent =
        "Failed Processes: " + failed.length;


    document.getElementById("resultsSection").scrollIntoView({

        behavior: "smooth"

    });

}


// 10. MEMORY VISUALIZATION
function displayMemoryBlocks(results) {

    const container = document.getElementById("memoryVisualization");

    container.innerHTML = "";

    blocks.forEach((size, index) => {

        const blockName = "B" + (index + 1);

        const process = results.find(

            result =>
                result.block === blockName &&
                result.status === "Allocated"

        );

        const div = document.createElement("div");

        div.className = process
            ? "memory-block allocated"
            : "memory-block free";


        const heading = document.createElement("h3");

        heading.textContent = blockName;

        const blockSize = document.createElement("p");

        blockSize.textContent = "Size: " + size + " KB";

        div.appendChild(heading);

        div.appendChild(blockSize);


        if (process) {

            const details = document.createElement("p");

            details.textContent = "Process: " + process.process;

            const fragmentation = document.createElement("p");

            fragmentation.textContent =
                "Unused: " + process.fragmentation + " KB";

            div.appendChild(details);

            div.appendChild(fragmentation);

        }

        else {

            const free = document.createElement("p");

            free.textContent = "FREE";

            div.appendChild(free);

        }

        container.appendChild(div);

    });

}


// 11. ALLOCATION RESULT TABLE
function displayResultTable(results) {

    const table = document.getElementById("resultTable");

    table.innerHTML = "";

    results.forEach(result => {

        const row = document.createElement("tr");

        const values = [

            result.process,

            result.size + " KB",

            result.block,

            result.status === "Allocated"
                ? result.block_size + " KB"
                : "-",

            result.status === "Allocated"
                ? result.fragmentation + " KB"
                : "-",

            result.status

        ];

        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (index === 5) {

                cell.className =
                    result.status === "Allocated"
                    ? "status-success"
                    : "status-failed";

            }

            row.appendChild(cell);

        });

        table.appendChild(row);

    });

}


// 12. RESET ALL DATA
function resetSimulation() {

    const confirmReset = confirm(
        "Are you sure you want to reset all data?"
    );

    if (!confirmReset) return;

    blocks = [];

    processes = [];

    document.getElementById("totalMemory").value = "";

    document.getElementById("blockSize").value = "";

    document.getElementById("processId").value = "";

    document.getElementById("processSize").value = "";

    document.getElementById("algorithm").value = "first";

    document.getElementById("errorMessage").textContent = "";

    document.getElementById("comparisonError").textContent = "";

    document.getElementById("comparisonResults").hidden = true;

    document.getElementById("comparisonTable").innerHTML = "";

    document.getElementById("utilizationChart").innerHTML = "";

    document.getElementById("fragmentationChart").innerHTML = "";

    document.getElementById("utilizationProgress").style.width = "0%";

    document.getElementById("progressLabel").textContent = "0% Used";

    displayBlocks();

    displayProcesses();

    hideResults();

}


// 13. COMPARE ALL FOUR ALGORITHMS
async function compareAlgorithms() {

    const totalMemory = Number(
        document.getElementById("totalMemory").value
    );

    const error = document.getElementById("comparisonError");

    const button = document.getElementById("compareBtn");

    error.textContent = "";

    if (!Number.isInteger(totalMemory) || totalMemory <= 0) {

        error.textContent = "Enter valid total memory!";

        return;
    }

    if (blocks.length === 0 || processes.length === 0) {

        error.textContent =
            "Add memory blocks and processes first!";

        return;
    }

    const totalBlockSize = blocks.reduce(
        (sum, size) => sum + size, 0
    );

    if (totalBlockSize > totalMemory) {

        error.textContent =
            "Total block size cannot exceed total memory!";

        return;
    }

    button.disabled = true;

    button.textContent = "Comparing...";

    try {

        const response = await fetch("/compare", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                total_memory: totalMemory,

                blocks: blocks,

                processes: processes

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.error || "Comparison failed!");

        }

        displayComparison(data.comparison);

    }

    catch (error) {

        error.textContent = error.message;

        console.error(error);

    }

    finally {

        button.disabled = false;

        button.textContent = "Compare All Algorithms";

    }

}


// 14. DISPLAY COMPARISON TABLE
function displayComparison(comparison) {

    const table = document.getElementById("comparisonTable");

    table.innerHTML = "";

    comparison.forEach(item => {

        const row = document.createElement("tr");

        const values = [

            item.algorithm,

            item.allocated,

            item.failed,

            item.allocated_memory + " KB",

            item.fragmentation + " KB",

            item.utilization + "%"

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        table.appendChild(row);

    });

    displayComparisonBars(comparison);

    document.getElementById("comparisonResults").hidden = false;

    document.getElementById("comparisonResults").scrollIntoView({

        behavior: "smooth"

    });

}


// 15. COMPARISON CHARTS
function displayComparisonBars(comparison) {

    const utilizationContainer =
        document.getElementById("utilizationChart");

    const fragmentationContainer =
        document.getElementById("fragmentationChart");

    utilizationContainer.innerHTML = "";

    fragmentationContainer.innerHTML = "";


    const maxFragmentation = Math.max(

        ...comparison.map(item => item.fragmentation),

        1

    );


    comparison.forEach(item => {


        // UTILIZATION CHART

        const utilizationRow = document.createElement("div");

        utilizationRow.className = "chart-row";

        const utilizationLabel = document.createElement("span");

        utilizationLabel.textContent = item.algorithm;

        const utilizationTrack = document.createElement("div");

        utilizationTrack.className = "chart-track";

        const utilizationFill = document.createElement("div");

        utilizationFill.className =
            "chart-fill utilization-fill";

        utilizationFill.style.width =
            Math.min(100, item.utilization) + "%";

        const utilizationValue = document.createElement("span");

        utilizationValue.textContent = item.utilization + "%";

        utilizationTrack.appendChild(utilizationFill);

        utilizationRow.append(

            utilizationLabel,

            utilizationTrack,

            utilizationValue

        );

        utilizationContainer.appendChild(utilizationRow);


        // FRAGMENTATION CHART

        const fragmentationRow = document.createElement("div");

        fragmentationRow.className = "chart-row";

        const fragmentationLabel = document.createElement("span");

        fragmentationLabel.textContent = item.algorithm;

        const fragmentationTrack = document.createElement("div");

        fragmentationTrack.className = "chart-track";

        const fragmentationFill = document.createElement("div");

        fragmentationFill.className =
            "chart-fill fragmentation-fill";

        const width =
            (item.fragmentation / maxFragmentation) * 100;

        fragmentationFill.style.width = width + "%";

        const fragmentationValue = document.createElement("span");

        fragmentationValue.textContent =
            item.fragmentation + " KB";

        fragmentationTrack.appendChild(fragmentationFill);

        fragmentationRow.append(

            fragmentationLabel,

            fragmentationTrack,

            fragmentationValue

        );

        fragmentationContainer.appendChild(fragmentationRow);

    });

}


// INITIAL DISPLAY
displayBlocks();

displayProcesses();
