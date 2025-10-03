from pyspark.sql import SparkSession
from pyspark.sql.functions import from_json, col
from pyspark.sql.types import StructType, StructField, DoubleType, StringType

spark = SparkSession.builder.appName("EarthquakeStream").getOrCreate()

schema = StructType([
    StructField("lat", DoubleType()),
    StructField("lon", DoubleType()),
    StructField("magnitude", DoubleType()),
    StructField("depth", DoubleType()),
    StructField("place", StringType())
])

# Example: Stream from Kafka or local JSON files
df = spark.readStream.schema(schema).json("data/stream/")
df.filter(col("magnitude") > 5).writeStream.format("console").start().awaitTermination()
